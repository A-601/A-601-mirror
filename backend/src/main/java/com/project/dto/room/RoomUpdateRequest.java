package com.project.dto.room;

import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class RoomUpdateRequest {
    private String roomId;
    private String title;
    private int maxUsers;
    private Boolean isPrivate;
    private String pin;
}
