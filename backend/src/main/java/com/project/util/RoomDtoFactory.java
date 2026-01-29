package com.project.util;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoomStatus;
import com.project.dto.game.GameStatusData;
import com.project.dto.game.RoomUserDto;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class RoomDtoFactory {
    private RoomDtoFactory() {}

    public static GameStatusData buildGameStatusData(RoomInfo roomInfo, Map<String, RoomPlayer> allPlayers) {
        List<RoomUserDto> userList = buildRoomUserList(allPlayers);

        return GameStatusData.builder()
                .hostId(roomInfo != null ? roomInfo.getHostId() : null)
                .title(roomInfo != null ? roomInfo.getTitle() : null)
                .currentUsers(allPlayers != null ? allPlayers.size() : 0)
                .maxUsers(roomInfo != null ? roomInfo.getMaxUsers() : 0)
                .status(roomInfo != null ? roomInfo.getStatus() : RoomStatus.WAITING)
                .userList(userList)
                .build();
    }

    public static List<RoomUserDto> buildRoomUserList(Map<String, RoomPlayer> allPlayers) {
        List<RoomUserDto> userList = new ArrayList<>();
        if (allPlayers != null) {
            for (RoomPlayer p : allPlayers.values()) {
                RoomUserDto userInfo = RoomUserDto.builder()
                        .userId(p.getUserId())
                        .nickName(p.getNickname())
                        .isReady(p.isReady())
                        .status(p.getStatus())
                        .image(p.getProfileImg())
                        .build();
                userList.add(userInfo);
            }
        }
        return userList;
    }
}
