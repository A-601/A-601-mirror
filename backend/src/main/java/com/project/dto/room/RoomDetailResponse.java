package com.project.dto;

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
