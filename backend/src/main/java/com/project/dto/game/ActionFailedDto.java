package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ActionFailedDto {
    private String type;
    private String message;
}
