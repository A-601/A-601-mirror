package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class IsHostDto {
    private String type;
    private Boolean isHost;
}
