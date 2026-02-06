package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class HostChangedDto {
    private String event;
    private String newHostId;
    private String timestamp;
}
