package com.project.dto.socket;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameStartResponse {
    private MessageType type; // MessageType.GAME_START
    private GameStartData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameStartData {
        private String role;
        private String another;
    }
}
