package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RoomDetailResponse {
    private String title;
    private int maxUsers;
    private Boolean isPrivate;
    private String pin;
}
