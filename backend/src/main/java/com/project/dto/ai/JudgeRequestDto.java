package com.project.dto.ai;

import com.fasterxml.jackson.annotation.JsonProperty; // 추가
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JudgeRequestDto {

    @JsonProperty("roomId") // Python의 roomId와 매핑
    private String roomId;

    @JsonProperty("day")
    private Integer day;

    @JsonProperty("pleas") // Python의 pleas와 매핑
    private List<JudgePleaDto> pleas;
}