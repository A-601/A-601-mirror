package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RoomDto {
    private String roomId;
    private String title;
    private Boolean isPrivate;
    private int currUsers;
    private int maxUsers;
    private String status;
}
