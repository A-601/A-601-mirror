package com.project.domain.redis;

import com.project.domain.type.RoomPhases;
import com.project.domain.type.RoomStatus;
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
public class RoomInfo {
    private String hostId;       // 방장 ID
    private String title;        // 방 제목
    private String password;     // 비밀번호 (null or empty if public)
    private int maxUsers;        // 최대 인원
    private RoomStatus status;   // WAITING, INGAME, FULL
    private RoomPhases phase;    // DAY, NIGHT, DEFENSE
    private long timerEndTime;   // 타이머 종료 시간 (Timestamp)
    private int currentTurn;     // 현재 턴 (1일차, 2일차...)
    private String aiScenario;   // AI 시나리오 텍스트
}
