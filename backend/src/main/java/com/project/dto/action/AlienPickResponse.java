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
public class AlienPickResponse {
    private MessageType type; // MessageType.ALIEN_PICK
    private AlienPickData data;

    @Getter
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AlienPickData {
        private String userId;
        private String targetUserId;
        private boolean confirmed;
    }
}
