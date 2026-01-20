package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class RoomCreateResponse {
    private String roomId;
    private String title;
}
