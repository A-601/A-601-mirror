package com.project.dto.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class IdCheckRequest {

    @NotBlank(message = "아이디는 필수 입력 값입니다.")
    @JsonProperty("login_id")
    private String loginId;
}
