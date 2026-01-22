package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class GameStartDto {
    private String type;
    private GameStartData data;
    
    @Getter
    @Builder
    public static class GameStartData {
        private String role;
        private String another;
    }
}
