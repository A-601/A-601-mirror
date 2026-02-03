package com.project.domain.user;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.LastModifiedDate;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "user_stats")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserStats {

    @Id
    private Long userId; // User ID와 동일하게 사용 (식별 관계)

    private Integer totalGames;
    private Integer humanWinCount;
    private Integer humanLossCount;
    private Integer alienWinCount;
    private Integer alienLossCount;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @Builder
    public UserStats(Long userId) {
        this.userId = userId;
        this.totalGames = 0;
        this.humanWinCount = 0;
        this.humanLossCount = 0;
        this.alienWinCount = 0;
        this.alienLossCount = 0;
        this.updatedAt = LocalDateTime.now();
    }

    public void updateStats(boolean isHuman, boolean isWin) {
        // Null checks for all fields to prevent NPE if DB has null values
        if (this.totalGames == null) this.totalGames = 0;
        
        if (this.humanWinCount == null) this.humanWinCount = 0;
        if (this.humanLossCount == null) this.humanLossCount = 0;
        if (this.alienWinCount == null) this.alienWinCount = 0;
        if (this.alienLossCount == null) this.alienLossCount = 0;

        this.totalGames++;
        if (isHuman) {
            if (isWin) this.humanWinCount++;
            else this.humanLossCount++;
        } else {
            if (isWin) this.alienWinCount++;
            else this.alienLossCount++;
        }
        this.updatedAt = LocalDateTime.now();
    }
}