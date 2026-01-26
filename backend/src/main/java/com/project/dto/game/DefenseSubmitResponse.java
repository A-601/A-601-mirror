package com.project.dto.game;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DefenseSubmitResponse {
    private String roomId;     // 방 ID
    private Integer day;       // 날짜(턴)
    private boolean submitted; // 제출 여부

}