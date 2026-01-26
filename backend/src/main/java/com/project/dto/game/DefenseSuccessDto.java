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
public class DefenseSuccessDto {
    private String roomId;    // 방 ID
    private Integer day;      // 현재 날짜(턴)
    private String userId;    // 변론 제출한 사용자 ID
    private String status;    // "SUBMITTED"
    private String issuedAt;  // 발행 시간 (ISO 8601 형식)

}