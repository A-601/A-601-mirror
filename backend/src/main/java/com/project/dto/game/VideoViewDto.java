package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class VideoViewDto {
    private String type;
    private String targetUserId;
    private Boolean isAlien;
}
