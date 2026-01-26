package com.project.dto.socket;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameOverResponse {
    private MessageType type; // MessageType.GAME_OVER
    private GameOverData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameOverData {
        private String winnerTeam; // "HUMAN" | "ALIEN"
        private List<SimpleUserDto> userList;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SimpleUserDto {
        private String userId;
    }
}
