package com.project.dto.user;

import lombok.Builder;
import lombok.Getter;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@Builder
@JsonPropertyOrder({ "id", "refreshToken", "accessToken" })
public class TokenResponse {

    private Long id;
    private String accessToken;
    private String refreshToken;
}
