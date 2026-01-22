package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PlayerDeathDto {
    private String type;
    private PlayerDeathData data;
    
    @Getter
    @Builder
    public static class PlayerDeathData {
        private String userId;
        private String reason;
        private String scenario;
    }
}
