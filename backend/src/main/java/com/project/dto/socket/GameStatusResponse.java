package com.project.dto.socket;

import com.project.domain.type.MessageType;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameStatusResponse {
    private MessageType type; // MessageType.GAME_STATUS
    private GameStatusData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GameStatusData {
        private String hostId;
        private String title;
        private int currentUsers;
        private int maxUsers;
        private RoomStatus status; // WAITING|FULL|INGAME
        private List<RoomUserDto> userList;
    }

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoomUserDto {
        private String userId;
        private String nickName;
        private Boolean isReady;
        private UserStatus status; // CONNECTED|CONNECTING
    }
}
