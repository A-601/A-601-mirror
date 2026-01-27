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
        private List<GameOverUserDto> userList;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameOverUserDto {
        private String userId;
        private String nickName;
        private String role;
    }
}
