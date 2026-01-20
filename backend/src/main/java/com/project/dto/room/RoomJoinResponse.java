package com.project.dto.room;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomJoinResponse {
    private String message;
    private String roomId;
    private String liveKitUrl;
    private String token;
    private Boolean isHost;  // 방장 여부
}
