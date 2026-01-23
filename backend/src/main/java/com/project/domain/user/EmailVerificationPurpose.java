package com.project.domain.user;

public enum EmailVerificationPurpose {
    SIGNUP,
    FIND_ID,
    RESET_PW;

    public static EmailVerificationPurpose from(String purpose) {
        try {
            return EmailVerificationPurpose.valueOf(purpose.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("지원하지 않는 인증 목적입니다: " + purpose);
        }
    }
}
