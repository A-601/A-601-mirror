package com.project.dto.ai;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonProperty;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JudgePleaDto {
    // private String userNickname; // Removed in favor of nickname
    private String message;

    @JsonProperty("userNickname")
    private String userNickname;
}