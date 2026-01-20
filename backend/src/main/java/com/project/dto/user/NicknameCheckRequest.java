package com.project.dto.user;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@NoArgsConstructor
@JsonPropertyOrder({ "nickname" })
public class NicknameCheckRequest {

    @NotBlank(message = "닉네임은 필수 입력 값입니다.")
    private String nickname;
}
