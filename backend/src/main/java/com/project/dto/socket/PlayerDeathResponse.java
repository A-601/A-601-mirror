package com.project.dto.socket;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.project.domain.type.DeathReason;
import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerDeathResponse {
    private MessageType type; // MessageType.PLAYER_DEATH
    private PlayerDeathData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlayerDeathData {
        private String userId;
        private DeathReason reason;
        
        @JsonProperty("Scenario")
        private String scenario;
    }
}
