package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class UserSignupResponse {

    private Long userId;

    @JsonProperty("login_id")
    private String loginId;

    private String nickname;
}
