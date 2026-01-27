package com.project.dto.room;

import com.project.domain.type.MessageType;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class UserLeftDto {
    private MessageType type; // MessageType.ROOM_EXIT
    private String userId;
    private String timestamp;
}
