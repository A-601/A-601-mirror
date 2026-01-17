package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@Builder
@AllArgsConstructor
@JsonPropertyOrder({ "userId", "login_id", "nickname" })
public class UserSignupResponse {

    private Long userId;

    @JsonProperty("login_id")
    private String loginId;

    private String nickname;
}
