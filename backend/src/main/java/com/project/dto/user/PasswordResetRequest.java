package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class PasswordResetRequest {

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SendOtp {
        @NotBlank(message = "아이디는 필수 입력값입니다.")
        @JsonProperty("login_id")
        private String loginId;

        @NotBlank(message = "이메일은 필수 입력값입니다.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        private String email;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VerifyOtp {
        @NotBlank(message = "아이디는 필수 입력값입니다.")
        @JsonProperty("login_id")
        private String loginId;

        @NotBlank(message = "이메일은 필수 입력값입니다.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        private String email;

        @NotBlank(message = "인증 코드는 필수 입력값입니다.")
        private String code;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VerifyResponse {
        @JsonProperty("reset_token")
        private String resetToken;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResetPassword {
        @NotBlank(message = "재설정 토큰은 필수입니다.")
        @JsonProperty("reset_token")
        private String resetToken;

        @NotBlank(message = "새로운 비밀번호는 필수 입력값입니다.")
        @JsonProperty("new_password")
        private String newPassword;
    }
}
