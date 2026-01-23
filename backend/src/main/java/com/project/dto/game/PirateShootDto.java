package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PirateShootDto {
    private String type;
    private String targetUserId;
    private Boolean success;
}
