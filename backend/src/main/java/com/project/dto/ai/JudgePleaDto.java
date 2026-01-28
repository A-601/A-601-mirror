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
    @JsonProperty("userId")
    private Integer userId;

    @JsonProperty("message")
    private String message;
}