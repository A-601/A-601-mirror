package com.project.dto.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@NoArgsConstructor
@JsonPropertyOrder({ "email" })
public class EmailVerificationRequest {
    @NotBlank(message = "이메일은 필수 입력 값입니다.")
    @Email(message = "올바른 이메일 형식이 아닙니다.")
    private String email;

    @NotBlank(message = "인증 목적은 필수 입력 값입니다.")
    @jakarta.validation.constraints.Pattern(regexp = "SIGNUP|FIND_ID", message = "purpose는 SIGNUP 또는 FIND_ID여야 합니다.")
    private String purpose;
}
