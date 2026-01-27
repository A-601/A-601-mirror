package com.project.dto.ai;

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
    private String roomId;
    private Integer day;
    private List<JudgePleaDto> pleas;
}
