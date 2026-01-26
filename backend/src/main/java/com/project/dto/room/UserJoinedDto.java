package com.project.dto.room;

import com.project.domain.type.MessageType;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserJoinedDto {
    private MessageType type; // MessageType.ROOM_ENTER
    private String userId;
    private String timestamp;
}
