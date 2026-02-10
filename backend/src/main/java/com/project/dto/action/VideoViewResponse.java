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
public class VideoViewResponse {
    private MessageType type; // MessageType.VIDEO_VIEW
    private String targetUserId; // who was viewed
    private boolean isAlien;
}
