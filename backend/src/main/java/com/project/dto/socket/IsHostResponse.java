package com.project.dto.socket;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IsHostResponse {
    private MessageType type; // MessageType.IS_HOST
    private boolean isHost;
}
