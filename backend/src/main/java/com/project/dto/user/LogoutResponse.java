package com.project.dto.user;

import lombok.AllArgsConstructor;
import lombok.Getter;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonPropertyOrder;

@Getter
@AllArgsConstructor
@JsonPropertyOrder({ "logoutAt" })
public class LogoutResponse {
    private LocalDateTime logoutAt;
}
