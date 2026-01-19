package com.project.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GamePhaseDto {
    private String phase;          // DAY or NIGHT
    private Integer currentTurn;   // 현재 턴
    private Integer currentUsers;  // 현재 인원
    private Long timerEnd;         // 타이머 종료 시간 (밀리초)
}
