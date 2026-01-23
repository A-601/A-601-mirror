package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class GameEndDto {
    private String type;
    private String message;
    private String status;
}
