package com.project.dto.game;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class GameStartBroadcastDto {
    private String type;
    private String message;
    private String status;
}
