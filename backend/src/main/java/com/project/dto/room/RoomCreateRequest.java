package com.project.dto.room;

import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class RoomCreateRequest {
    private String title;
    private int maxUsers;
    private Boolean isPrivate;
    private String pin;
}
