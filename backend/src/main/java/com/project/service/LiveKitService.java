package com.project.service;

import io.livekit.server.AccessToken;
import io.livekit.server.RoomName;
import io.livekit.server.RoomJoin;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import io.livekit.server.RoomServiceClient;
import livekit.LivekitModels;
import retrofit2.Response;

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

    @Getter
    @Value("${livekit.url.front}")
    private String liveKitUrlFront;

    public String createToken(String roomId, String userId, String name, String role) {
        AccessToken token = new AccessToken(apiKey, apiSecret);
        token.setName(userId);
        token.setIdentity(name);
        
        // Grant permissions
        token.addGrants(new RoomJoin(true), new RoomName(roomId));

        // Metadata (Optional - e.g. Game Role)
        if (role != null) {
            token.setMetadata("{\"role\":\"" + role + "\"}");
        }

        token.setTtl(3600); // 1 hour

        return token.toJwt();
    }

    // livekit 브로드 캐스트 권한 처리 
    public boolean blockParticipantPubSub(String roomId, String identity, boolean canPublish, boolean canSubscribe) {
        try {
            RoomServiceClient client = RoomServiceClient.createClient(liveKitUrl, apiKey, apiSecret);

            LivekitModels.ParticipantPermission permission = LivekitModels.ParticipantPermission.newBuilder()
                    .setCanPublish(canPublish)
                    .setCanSubscribe(canSubscribe)
                    .setCanPublishData(canSubscribe)
                    .build();

            Response<LivekitModels.ParticipantInfo> resp = client.updateParticipant(roomId, identity, null, null, permission, null).execute();
            if (resp.isSuccessful()) {
                log.info("LiveKit participant permission updated - room: {}, identity: {}, canPublish: {}, canSubscribe: {}", roomId, identity, canPublish, canSubscribe);
                return true;
            } else {
                log.error("Failed to update LiveKit participant permission - room: {}, identity: {}, code: {}, msg: {}", roomId, identity, resp.code(), resp.errorBody() != null ? resp.errorBody().string() : "");
            }
        } catch (Exception e) {
            log.error("Exception while updating LiveKit participant permission", e);
        }
        return false;
    }
}
