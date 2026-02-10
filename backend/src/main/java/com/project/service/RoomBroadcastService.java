package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.MessageType;
import com.project.dto.ChatMessageDto;
import com.project.dto.game.ActionFailedDto;
import com.project.dto.game.GameOverResponse;
import com.project.dto.room.UserJoinedDto;
import com.project.dto.room.UserLeftDto;
import com.project.dto.room.HostChangedDto;
import com.project.dto.game.GameStatusResponse;
import com.project.dto.game.GameStatusData;
import com.project.util.RoomDtoFactory;
import com.project.dto.game.IsHostResponse;
import com.project.dto.ai.AiResultEnvelopeDto;
import com.project.dto.game.GameStartResponse;
import com.project.dto.game.PlayerDeathResponse;
import com.project.dto.action.AllRolesResponse;
import com.project.dto.action.VideoViewResponse;
import com.project.dto.action.AlienPickResponse;
import com.project.repository.RedisRoomRepository;
import com.project.domain.type.DeathReason;
import com.project.dto.game.PlayerDeathData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.List;
import java.util.Comparator;
import java.util.stream.Collectors;
import com.project.domain.type.RoomStatus;

/**
 * 방 메시지 브로드캐스트 서비스
 * 역할:
 * - 특정 방의 모든 클라이언트에게 메시지 전송
 * - RoomLog에 메시지 기록 (나중에 게임 로그 조회 시 활용)
 * - Spring의 SimpMessagingTemplate을 사용한 STOMP 메시지 발송
 * STOMP 토픽:
 * - /topic/room/{roomId}/... → 방의 모든 클라이언트가 수신
 * - /user/queue/... → 특정 사용자만 수신
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RoomBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;
    private final RedisRoomRepository redisRoomRepository;
    private final RoomLogService roomLogService;
    private final LiveKitService liveKitService;

    /**
     * 통합된 플레이어 사망 처리 로직
     */
    public void handlePlayerDeath(String roomId, String targetUserId, DeathReason reason, String scenario) {
        RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
        if (targetPlayer == null || !targetPlayer.isAlive()) return;

        // 1. Mark as Dead
        targetPlayer.setAlive(false);
        redisRoomRepository.addPlayer(roomId, targetPlayer);

        // 2. Block LiveKit Pub/Sub
        try {
            boolean ok = liveKitService.blockParticipantPubSub(roomId, targetPlayer.getNickname(), false, true);
            log.info("LiveKit block for killed player {} in room {} => {}", targetUserId, roomId, ok);
        } catch (Exception e) {
            log.error("Error blocking LiveKit participant for killed player {}", targetUserId, e);
        }

        // 3. Broadcast Death Message (Public)
        PlayerDeathData deathData = PlayerDeathData.builder()
                .userId(targetUserId)
                .reason(reason)
                .scenario(scenario)
                .build();

        broadcastPlayerDeath(roomId, PlayerDeathResponse.builder()
                .type(MessageType.PLAYER_DEATH)
                .data(deathData)
                .build());

        // 4. Send All Roles to the Dead Player (Private)
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        if (allPlayers != null) {
            List<AllRolesResponse.UserRole> roleList = allPlayers.values().stream()
                    .map(p -> AllRolesResponse.UserRole.builder()
                            .userId(p.getUserId())
                            .role(p.getRole())
                            .build())
                    .collect(Collectors.toList());

            AllRolesResponse allRolesResponse = AllRolesResponse.builder()
                    .type(MessageType.ALL_ROLES)
                    .userRole(roleList)
                    .build();

            sendPrivateMessage("/topic/room/" + roomId + "/" + targetUserId, allRolesResponse);
        }
    }

    /**
     * 관전자(죽은 플레이어)들에게 액션 결과 브로드캐스트
     */
    public void broadcastActionToSpectators(String roomId, Object payload) {
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        if (allPlayers == null) return;

        for (RoomPlayer p : allPlayers.values()) {
            if (!p.isAlive()) { // 죽은 사람 = 관전자
                 sendPrivateMessage("/topic/room/" + roomId + "/" + p.getUserId(), payload);
            }
        }
    }

    /**
     * 특정 방의 모든 클라이언트에게 메시지 브로드캐스트
     * 매커니즘:
     * - SimpMessagingTemplate.convertAndSend() 사용
     * - 모든 구독자가 메시지 수신
     *
     * @param roomId 목표 방 ID
     * @param destination 메시지 종류 (user-joined, chat, game-status 등)
     * @param payload 메시지 내용 (Object → JSON 자동 변환)
     */
    public void broadcastToRoom(String roomId, String destination, Object payload) {
        String topic = "/topic/room/" + roomId + "/" + destination;
        messagingTemplate.convertAndSend(topic, payload);
        log.debug("브로드캐스트 전송 - roomId: {}, destination: {}", roomId, destination);
    }

    /**
     * 사용자가 방에 입장했음을 다른 사용자들에게 알림
     *
     * @param roomId 입장한 방 ID
     * @param userId 입장한 사용자 ID
     */
    public void notifyUserJoined(String roomId, String userId) {
        UserJoinedDto message = UserJoinedDto.builder()
            .type(MessageType.ROOM_ENTER)
            .userId(userId)
            .timestamp(String.valueOf(System.currentTimeMillis()))
            .build();

        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);

        broadcastGameStatus(roomId);
        log.info("✅ [notifyUserJoined] GAME_STATUS 전송 - roomId: {}, userId: {}", roomId, userId);

        log.info("사용자 입장 알림 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 사용자가 방에서 나갔음을 다른 사용자들에게 알림
     *
     * @param roomId 나간 방 ID
     * @param userId 나간 사용자 ID
     */
    public void notifyUserLeft(String roomId, String userId) {
        UserLeftDto message = UserLeftDto.builder()
            .type(MessageType.ROOM_EXIT)
            .userId(userId)
            .timestamp(String.valueOf(System.currentTimeMillis()))
            .build();

        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);

        broadcastGameStatus(roomId);

        // 남아있는 모든 플레이어에게 방장 여부 업데이트 (방장이 나갔을 수 있음)
        broadcastHostStatusToAllPlayers(roomId);

        log.info("사용자 퇴장 알림 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 게임 상태 변경 알림
     *
     * @param roomId 방 ID
     */
    public void updateGameStatus(String roomId) {
        broadcastGameStatus(roomId);
        log.info("✅ [updateGameStatus] GAME_STATUS 전송 - roomId: {}", roomId);
    }

    /**
     * 소켓 연결 시 현재 방 상태 전송 (게임 상태)
     *
     * @param roomId 방 ID
     */
    public void broadcastGameStatusOnConnect(String roomId) {
        // inline GameStatusResponse 생성

        broadcastGameStatus(roomId);
        log.info("✅ [broadcastGameStatusOnConnect] GAME_STATUS 전송 - roomId: {}", roomId);
    }

    /**
     * 채팅 메시지 브로드캐스트
     *
     * @param roomId 방 ID
     * @param userId 메시지 전송자 ID
     * @param content 메시지 내용
     */
    public void broadcastChatMessage(String roomId, String userId, String content) {
        ChatMessageDto message = ChatMessageDto.builder()
                .type(MessageType.CHAT)
                .roomId(roomId)
                .userId(userId)
                .content(content)
                .timestamp(String.valueOf(System.currentTimeMillis()))
                .build();

        roomLogService.saveRoomLog(roomId, "CHAT", content, userId);
        // send under generic chat topic
        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);
        log.info("채팅 메시지 브로드캐스트 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 방장 변경 알림
     *
     * @param roomId 방 ID
     * @param newHostId 새로운 방장 ID
     */
    public void notifyHostChanged(String roomId, String newHostId) {
        HostChangedDto message = HostChangedDto.builder()
            .event("HOST_CHANGED")
            .newHostId(newHostId)
            .timestamp(String.valueOf(System.currentTimeMillis()))
            .build();
        broadcastToRoom(roomId, "host-changed", message);
        log.info("👑 방장 변경 알림 - roomId: {}, newHostId: {}", roomId, newHostId);
    }

    /**
     * 방의 모든 플레이어에게 방장 여부 업데이트 전송
     * 사용자 퇴장 후 호출되어 남아있는 플레이어들의 방장 상태를 갱신
     *
     * @param roomId 방 ID
     */
    public void broadcastHostStatusToAllPlayers(String roomId) {
        try {
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
            
            if (roomInfo == null || allPlayers == null || allPlayers.isEmpty()) {
                return;
            }
            
            // 각 플레이어별로 개인 토픽에 IS_HOST 메시지 전송
            for (RoomPlayer player : allPlayers.values()) {
                boolean isHost = roomInfo.getHostId().equals(player.getUserId());
                
                String userId = player.getUserId();
                
                IsHostResponse hostDto = IsHostResponse.builder()
                    .type(MessageType.IS_HOST)
                    .isHost(isHost)
                    .build();
                
                // 개인 토픽으로 전송
                messagingTemplate.convertAndSend(
                    "/topic/room/" + roomId + "/" + userId, 
                    hostDto
                );
                
                log.info("✅ IS_HOST 업데이트 전송 - roomId: {}, userId: {}, isHost: {}, destination: /topic/room/{}/{}", 
                         roomId, player.getUserId(), isHost, roomId, userId);
            }
        } catch (Exception e) {
            log.warn("방장 상태 브로드캐스트 실패 - roomId: {}", roomId, e);
        }
    }

    // 방 상태 브로드 캐스트
    private void broadcastGameStatus(String roomId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        GameStatusData data = RoomDtoFactory.buildGameStatusData(roomInfo, allPlayers);
        GameStatusResponse statusMsg = GameStatusResponse.builder()
            .type(MessageType.GAME_STATUS)
            .data(data)
            .build();
        messagingTemplate.convertAndSend("/topic/room/" + roomId, statusMsg);
    }

    public void broadcastAiResult(String roomId, AiResultEnvelopeDto envelope) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, envelope);
        log.info("✅ [broadcastAiResult] AIRESULT 전송 - roomId: {}, executionUser: {}", roomId, envelope.getExecutionUser());
    }

    public void broadcastPlayerDeath(String roomId, PlayerDeathResponse response) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, response);
    }
    
    public void broadcastGameOver(String roomId, GameOverResponse response) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId, response);
        log.info("🏁 GameOver 전송 - roomId: {}", roomId);
    }
    
    public void sendVideoView(String roomId, String userId, VideoViewResponse response) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + userId, response);
    }
    
    public void sendAlienPick(String roomId, String userId, AlienPickResponse response) {
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + userId, response);
    }
    
    public void sendGameStart(String roomId, String userId, GameStartResponse response) {
        String topic = "/topic/room/" + roomId + "/" + userId;
        messagingTemplate.convertAndSend(topic, response);
        log.info("🎯 GameStart 전송 - Topic: {}, Payload: {}", topic, response);
    }

    public void sendActionFailed(String roomId, String userId, String message) {
        ActionFailedDto failedDto = ActionFailedDto.builder()
                .type("ACTION_FAILED")
                .message(message)
                .build();
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + userId, failedDto);
    }
    
    public void sendPrivateMessage(String destination, Object payload) {
        messagingTemplate.convertAndSend(destination, payload);
    }

    /**
     * 방에서 특정 플레이어를 제거하고 관련 알림/호스트 위임을 처리합니다.
     * GamePhaseService와 같은 곳에서 leaveRoom을 직접 호출할 수 없는 경우 이 메서드를 사용하세요.
     */
    public void removePlayerFromRoom(String roomId, String userId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) return;

        RoomPlayer existingPlayer = redisRoomRepository.getPlayer(roomId, userId);
        if (existingPlayer == null) {
            log.info("removePlayerFromRoom: player not found - roomId: {}, userId: {}", roomId, userId);
            return;
        }

        redisRoomRepository.removePlayer(roomId, userId);

        Map<String, RoomPlayer> remainingPlayers = redisRoomRepository.getAllPlayers(roomId);

        if (remainingPlayers == null || remainingPlayers.isEmpty()) {
            // 방에 남은 인원 없음: 방 정보 삭제
            redisRoomRepository.deleteRoomInfo(roomId);
            redisRoomRepository.removeTitle(info.getTitle());
        } else {
            // 나간 사람이 방장이면 방장 위임
            if (info.getHostId().equals(userId)) {
                String newHostId = remainingPlayers.values().stream()
                        .min(Comparator.comparingLong(RoomPlayer::getJoinedAt))
                        .map(RoomPlayer::getUserId)
                        .orElse(remainingPlayers.keySet().iterator().next());

                info.setHostId(newHostId);
                redisRoomRepository.saveRoomInfo(roomId, info);

                RoomPlayer newHost = redisRoomRepository.getPlayer(roomId, newHostId);
                if (newHost != null) {
                    newHost.setReady(true);
                    redisRoomRepository.addPlayer(roomId, newHost);
                }

                // 알림 및 상태 갱신
                notifyHostChanged(roomId, newHostId);
                broadcastGameStatusOnConnect(roomId);
            }

            // FULL 상태였다면 다시 WAITING으로 변경
            if (RoomStatus.FULL.equals(info.getStatus())) {
                info.setStatus(RoomStatus.WAITING);
                redisRoomRepository.saveRoomInfo(roomId, info);
            }
        }

        // 방 유저에게 알리기
        notifyUserLeft(roomId, userId);
    }
}