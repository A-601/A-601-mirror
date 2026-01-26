package com.project.dto.socket;

import com.project.domain.type.MessageType;
import com.project.domain.type.RoomPhases;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GamePhaseResponse {
    private MessageType type; // MessageType.GAME_STATUS
    private GamePhaseData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GamePhaseData {
        private int currentUsers;
        private RoomPhases phase; // DAY | NIGHT | DEFENSE
        private long timerEnd;
        private int currentTurn;
    }
}
