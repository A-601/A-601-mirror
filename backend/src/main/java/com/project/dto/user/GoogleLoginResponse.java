package com.project.dto.user;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GoogleLoginResponse {
    private String accessToken;
    private String refreshToken;
    private boolean isNewMember;
    private UserSummary user;

    @Getter
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class UserSummary {
        private Long id;
        private String email;
        private String nickname;
        private String provider;
    }
}
