package com.project.service;

import io.livekit.server.AccessToken;
import io.livekit.server.RoomName;
import io.livekit.server.RoomJoin;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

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

    public String createToken(String roomId, String userId, String name, String role) {
        AccessToken token = new AccessToken(apiKey, apiSecret);
        token.setName(name);
        token.setIdentity(userId);
        
        // Grant permissions
        token.addGrants(new RoomJoin(true), new RoomName(roomId));

        // Metadata (Optional - e.g. Game Role)
        if (role != null) {
            token.setMetadata("{\"role\":\"" + role + "\"}");
        }

        token.setTtl(3600); // 1 hour

        return token.toJwt();
    }
}
