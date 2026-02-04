package com.project.domain.game;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "games")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Game {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime startedAt;
    private LocalDateTime endedAt;

    @Column(length = 20)
    private String winnerTeam; // "HUMAN" or "ALIEN"

    private Integer totalTurn;

    @lombok.Builder
    public Game(LocalDateTime startedAt, LocalDateTime endedAt, String winnerTeam, Integer totalTurn) {
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.winnerTeam = winnerTeam;
        this.totalTurn = totalTurn;
    }
}
