package com.project.domain.redis;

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
public class RoomLog {
    private String type;          // 로그 타입 (CHAT, NOTICE, KILL, HEAL...)
    private String msg;           // 메시지 내용 (또는 AI 판결문)
    private String userId;        // 행동 주체 (발화자)
    private String targetUserId;  // 대상 주체 (피해자 등)
    private String time;          // 발생 시각 (ISO 8601 string or Timestamp)
}
