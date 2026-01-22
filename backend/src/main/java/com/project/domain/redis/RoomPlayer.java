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
public class RoomPlayer {
    private String userId;        // 유저 아이디 (loginId)
    private String nickname;      // 닉네임
    private String profileImg;    // 프로필 이미지 URL
    private String role;          // 직업 (NONE, RESEARCH, ALIEN)
    private boolean isAlive;      // 생존 여부
    private String status;        // CONNECT, ONLINE, OFFLINE
    private String socketSessionId; // 웹소켓 세션 ID
    private Long joinedAt;        // 참가 시각 (타임스탬프)
    private String accessToken;   // 개인 토픽 라우팅용 액세스 토큰
}
