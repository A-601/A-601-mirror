package com.project.dto.mypage;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;

import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class ChangePasswordRequest {

    @NotBlank(message = "새 비밀번호는 필수 입력 값입니다.")
    // 정규식은 기존 회원가입/로그인 등에서 사용하는 정책과 동일하게 가져갈 수 있음.
    // 일단 기본적으로 빈 값 체크만 추가하고, 필요시 정규식 추가.
    @JsonProperty("new_password")
    private String newPassword;
}
