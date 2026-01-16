package com.project.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * 방 연결 응답 DTO
 *
 * 서버에서 클라이언트로 반환하는 데이터:
 * {
 *   "message": "참가 성공" | "비번이 틀렸습니다." | "이미 다 찬 방입니다.",
 *   "roomId": "room-uuid-001",
 *   "liveKitUrl": "wss://...",  // 추후 구현
 *   "token": "eyJh...z",        // 추후 구현
 *   "success": true | false
 * }
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomConnectResponse {

    @JsonProperty("userId")
    private String userId;  // 응답을 받을 사용자 ID (필터링용)

    @JsonProperty("message")
    private String message;

    @JsonProperty("roomId")
    private String roomId;

    @JsonProperty("liveKitUrl")
    private String liveKitUrl;  // wss://... (추후 구현)

    @JsonProperty("token")
    private String token;  // LiveKit 토큰 (추후 구현)

    @JsonProperty("success")
    private boolean success;

    @JsonProperty("isHost")
    private boolean isHost;  // 방장 여부
}