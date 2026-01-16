package com.project.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 방 연결 요청 DTO
 *
 * 클라이언트에서 전송하는 데이터:
 * {
 *   "roomId": "room-uuid-001",
 *   "password": "123" | ""
 * }
 *
 * password 규칙:
 * - null 또는 "" → 공개 방 (비밀번호 검증 스킵)
 * - "123" → 비공개 방 (비밀번호 검증 필수)
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomConnectRequest {

    @NotBlank(message = "Room ID is required")
    @JsonProperty("roomId")
    private String roomId;

    @JsonProperty("password")
    private String password;  // null, "", or "1234"
}