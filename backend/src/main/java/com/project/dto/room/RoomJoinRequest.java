package com.project.dto.room;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RoomJoinRequest {
    private String roomId;      // 방 ID
    private String password;    // 방정보 비밀번호 (옵션)
}
