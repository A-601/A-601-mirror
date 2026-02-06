package com.project.dto.game;

import com.project.domain.type.RoomStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameStatusData {
    private String hostId;
    private String title;
    private int currentUsers;
    private int maxUsers;
    private RoomStatus status; // WAITING|FULL|INGAME
    private List<RoomUserDto> userList;
}
