package com.project.dto.action;

import com.project.domain.type.MessageType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SystemShieldResponse {
    private MessageType type; // MessageType.SYS_PICK
    private String targetUserId; // who was shielded
}
