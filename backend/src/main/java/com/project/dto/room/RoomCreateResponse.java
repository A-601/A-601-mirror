package com.project.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RoomCreateResponse {
    private String roomId;
    private String title;
}
