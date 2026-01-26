package com.project.domain.redis;

import com.project.domain.type.UserStatus;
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
    private UserStatus status;    // UserStatus Enum
    private String socketSessionId; // 웹소켓 세션 ID
    private Long joinedAt;        // 참가 시각 (타임스탬프)
    private String accessToken;   // 개인 토픽 라우팅용 액세스 토큰
    private boolean isReady;      // 준비 상태 (호스트는 항상 true, 다른 플레이어는 false)
    private boolean hasUsedSkill; // 특수 능력 사용 여부 (밀항자 총알 등)
}
