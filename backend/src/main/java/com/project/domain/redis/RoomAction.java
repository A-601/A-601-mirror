package com.project.domain.redis;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoomAction {
    private String userId;        // 행동한 유저 ID (Hash Key로도 쓰이지만, 데이터 무결성 위해 포함)
    private String role;          // 직업 (MAFIA, DOCTOR, POLICE...)
    private String targetUserId;  // 타겟 유저 ID
}
