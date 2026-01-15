package com.project.domain.game;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "game_logs")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GameLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // FK 종속성 제거 -> ID만 저장
    @Column(name = "game_id")
    private Long gameId;

    private Integer turn; // 1일차, 2일차

    @Column(length = 30)
    private String logType; // 처형, 킬, 힐, 채팅 등

    @Column(columnDefinition = "TEXT")
    private String content; // AI 판결문 등

    private Long userId;        // 행동한 사람 (nullable)
    private Long targetUserId;  // 선택된 대상 (nullable)

    private LocalDateTime createdAt;
}
