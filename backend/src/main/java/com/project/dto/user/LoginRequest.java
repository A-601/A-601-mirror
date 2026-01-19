package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@NoArgsConstructor
@JsonPropertyOrder({ "login_id", "password" })
public class LoginRequest {

    @NotBlank(message = "아이디를 입력해주세요.")
    @JsonProperty("login_id")
    private String loginId;

    @NotBlank(message = "비밀번호를 입력해주세요.")
    private String password;
}
