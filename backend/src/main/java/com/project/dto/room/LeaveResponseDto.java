package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class LeaveResponseDto {
    private boolean success;
    private String message;
}
