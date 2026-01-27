package com.project.service;

import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomPhases;
import com.project.repository.RedisRoomRepository;
import io.livekit.server.AccessToken;
import io.livekit.server.RoomJoin;
import io.livekit.server.RoomName;
import io.livekit.server.RoomServiceClient;
import jakarta.annotation.PostConstruct;
import livekit.LivekitModels.ParticipantInfo;
import livekit.LivekitModels.ParticipantPermission;
import livekit.LivekitModels.TrackInfo;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import okhttp3.ResponseBody;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import retrofit2.Call;
import retrofit2.Response;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class LiveKitService {

    @Value("${livekit.api.key}")
    private String apiKey;

    @Value("${livekit.api.secret}")
    private String apiSecret;

    @Getter
    @Value("${livekit.url}")
    private String liveKitUrl;

    private RoomServiceClient roomServiceClient;
    private final RedisRoomRepository redisRoomRepository;

    @PostConstruct
    public void init() {
        if (liveKitUrl == null || liveKitUrl.isBlank()) {
            log.warn("LiveKit URL is not configured. Features disabled.");
            return;
        }

        // URL Protocol 보정 (ws -> http, wss -> https)
        String baseUrl = liveKitUrl.replaceFirst("^ws://", "http://")
                                   .replaceFirst("^wss://", "https://");
        try {
            this.roomServiceClient = RoomServiceClient.create(baseUrl, apiKey, apiSecret);
            log.info("LiveKit RoomServiceClient initialized successfully.");
        } catch (Exception e) {
            log.error("Failed to initialize LiveKit RoomServiceClient.", e);
        }
    }

    /**
     * 현재 게임 페이즈에 맞춰 방 내 모든 플레이어의 미디어 권한(Publish/Subscribe)을 일괄 적용합니다.
     */
    public void applyPhaseMediaPolicy(String roomId, RoomPhases phase) {
        if (!isClientAvailable()) return;

        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty()) return;

        log.info("Applying media policy for room {} in phase {}", roomId, phase);

        players.values().forEach(player -> {
            try {
                // 1. 권한 계산
                boolean canPublish = canPublishInPhase(player, phase);
                boolean canSubscribe = canSubscribeInPhase(player, phase);

                ParticipantPermission permission = ParticipantPermission.newBuilder()
                        .setCanPublish(canPublish)
                        .setCanSubscribe(canSubscribe)
                        .setCanPublishData(canPublish)
                        .build();

                // 2. LiveKit 권한 업데이트 요청
                updateParticipantPermission(roomId, player.getUserId(), permission);

                // 3. (안전장치) 트랙 강제 Mute/Unmute 처리
                // 권한을 뺏더라도 기존 트랙이 남아있을 수 있으므로 명시적으로 제어
                setMuteStatus(roomId, player.getUserId(), !canPublish);

            } catch (Exception e) {
                log.error("Failed to apply policy for user {} in room {}", player.getUserId(), roomId, e);
            }
        });
    }

    /**
     * LiveKit 접속용 토큰 생성
     */
    public String createToken(String roomId, String userId, String name, String role) {
        AccessToken token = new AccessToken(apiKey, apiSecret);
        // identity must be the participant id (use our userId), name is the display name
        token.setIdentity(userId);
        token.setName(name);
        
        // Grant permissions
        token.addGrants(new RoomJoin(true), new RoomName(roomId));

        // Metadata (Optional - e.g. Game Role)
        if (role != null) {
            token.setMetadata("{\"role\":\"" + role + "\"}");
        }

        token.setTtl(3600); // 1시간 유효
        return token.toJwt();
    }

    /**
     * 특정 유저 강제 음소거/화면끄기 (Mute)
     */
    public void muteUser(String roomName, String userId) {
        setMuteStatus(roomName, userId, true);
        log.info("💀 User muted: {}", userId);
    }

    /**
     * 특정 유저 음소거 해제 (Unmute)
     */
    public void unmuteUser(String roomName, String userId) {
        setMuteStatus(roomName, userId, false);
        log.info("👼 User unmuted: {}", userId);
    }

    // =================================================================================
    // Private Helper Methods
    // =================================================================================

    private boolean isClientAvailable() {
        if (roomServiceClient == null) {
            log.warn("RoomServiceClient is null. Check LiveKit configuration.");
            return false;
        }
        return true;
    }

    /**
     * 페이즈 및 역할에 따른 Publish(말하기/송출) 권한 여부 판단
     */
    private boolean canPublishInPhase(RoomPlayer p, RoomPhases phase) {
        if (!p.isAlive()) return false; // 죽은 자는 말이 없다 (공통)

        if (RoomPhases.NIGHT.equals(phase)) {
            // 밤에는 에일리언만 대화 가능
            return RoleStatus.ALIEN.name().equals(p.getRole());
        }
        // 낮은 살아있으면 누구나 가능
        return true;
    }

    /**
     * 페이즈 및 역할에 따른 Subscribe(듣기/보기) 권한 여부 판단
     */
    private boolean canSubscribeInPhase(RoomPlayer p, RoomPhases phase) {
        if (RoomPhases.NIGHT.equals(phase)) {
            // 밤에는 에일리언끼리만 서로 들림 (혹은 기획에 따라 변경 가능)
            return RoleStatus.ALIEN.name().equals(p.getRole());
        }
        // 낮은 죽은 사람도 듣기는 가능 (관전 모드) -> 기획에 따라 p.isAlive() 추가 가능
        return true; 
    }

    /**
     * LiveKit 서버에 권한 업데이트 요청 전송
     */
    private void updateParticipantPermission(String roomId, String userId, ParticipantPermission permission) {
        executeCall(
            roomServiceClient.updateParticipant(roomId, userId, String.valueOf(permission)),
            "Update permission for " + userId
        );
    }

    /**
     * 유저의 모든 트랙을 Mute 하거나 Unmute 처리
     */
    private void setMuteStatus(String roomName, String userId, boolean mute) {
        if (!isClientAvailable()) return;

        // 1. 유저 정보 조회
        ParticipantInfo participant = executeCall(
            roomServiceClient.getParticipant(roomName, userId),
            "Get participant " + userId
        );

        if (participant == null) return;

        // 2. 모든 트랙 순회하며 상태 변경
        List<TrackInfo> tracks = participant.getTracksList();
        for (TrackInfo track : tracks) {
            executeCall(
                roomServiceClient.mutePublishedTrack(roomName, userId, track.getSid(), mute),
                (mute ? "Mute" : "Unmute") + " track " + track.getSid()
            );
        }
    }

    /**
     * Retrofit Call 실행 및 예외 처리를 담당하는 공통 메서드
     */
    private <T> T executeCall(Call<T> call, String actionDescription) {
        try {
            Response<T> response = call.execute();
            if (response.isSuccessful()) {
                return response.body();
            } else {
                log.warn("Failed to {}: code={}, error={}", 
                    actionDescription, response.code(), extractErrorMessage(response));
            }
        } catch (IOException e) {
            log.error("Network error during {}: {}", actionDescription, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error during {}: {}", actionDescription, e.getMessage());
        }
        return null;
    }

    private String extractErrorMessage(Response<?> resp) {
        if (resp == null || resp.errorBody() == null) return "Unknown error";
        try (ResponseBody body = resp.errorBody()) {
            return body.string();
        } catch (IOException e) {
            return "Error reading error body";
        }
    }
}