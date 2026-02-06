package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonPropertyOrder;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@JsonPropertyOrder({ "refresh_token" })
public class ReissueRequest {

    @NotBlank(message = "Refresh Token은 필수입니다.")
    @JsonProperty("refresh_token")
    private String refreshToken;
}
