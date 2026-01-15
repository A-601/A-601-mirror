package com.project.domain.user;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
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
}
