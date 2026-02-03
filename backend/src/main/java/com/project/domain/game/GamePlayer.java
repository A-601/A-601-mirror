package com.project.domain.game;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "game_players")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GamePlayer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // FK 종속성 제거 -> ID만 저장
    @Column(name = "game_id")
    private Long gameId;

    @Column(name = "user_id")
    private Long userId;

    @Column(length = 30)
    private String role;

    @Column(length = 20)
    private String team;

    private Boolean isWinner;
    private Boolean isAlive; // 끝까지 살았는지 여부
    
    private Integer diedAtTurn; // 0이면 생존, 2면 2일차 사망

    @lombok.Builder
    public GamePlayer(Long gameId, Long userId, String role, String team, Boolean isWinner, Boolean isAlive, Integer diedAtTurn) {
        this.gameId = gameId;
        this.userId = userId;
        this.role = role;
        this.team = team;
        this.isWinner = isWinner;
        this.isAlive = isAlive;
        this.diedAtTurn = diedAtTurn;
    }
}
