package com.project.dto.room;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserJoinedDto {
    private String type;
    private String userId;
    private String timestamp;
}
