package com.project.dto.game;

import com.project.domain.type.RoomPhases;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class GamePhaseMessageDto {
    private String type;
    private GamePhaseData data;
    
    @Getter
    @Builder
    public static class GamePhaseData {
        private RoomPhases phase;
        private int currentTurn;
        private int currentUsers;
        private long timerEnd;
    }
}
