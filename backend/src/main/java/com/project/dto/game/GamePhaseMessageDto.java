package com.project.dto.game;

import com.project.domain.type.RoomPhases;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Getter
@Builder
@ToString
@NoArgsConstructor
@AllArgsConstructor
public class GamePhaseMessageDto {
    private String type;
    private GamePhaseData data;
    
    @Getter
    @Builder
    @ToString
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GamePhaseData {
        private RoomPhases phase;
        private int currentTurn;
        private int currentUsers;
        private long timerEnd;
        private long duration;
    }
}
