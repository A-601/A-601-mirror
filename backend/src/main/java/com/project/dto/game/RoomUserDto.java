package com.project.dto.game;

import com.project.domain.type.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomUserDto {
    private String userId;
    private String nickName;
    private Boolean isReady;
    private UserStatus status; // CONNECTED|CONNECTING
    private Integer image;
}
