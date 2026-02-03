package com.project.service;

import com.project.domain.game.Game;
import com.project.domain.game.GamePlayer;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.user.UserStats;
import com.project.repository.GamePlayerRepository;
import com.project.repository.GameRepository;
import com.project.repository.UserRepository;
import com.project.repository.UserStatsRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameHistoryService {

    private final GameRepository gameRepository;
    private final GamePlayerRepository gamePlayerRepository;
    private final UserStatsRepository userStatsRepository;
    private final UserRepository userRepository;

    /**
     * 게임 결과 및 유저 승리 데이터 DB 저장
     */
    @Transactional
    public void saveGameRecord(String winnerTeam, Map<String, RoomPlayer> players, int totalTurn) {
        log.info("Starting saveGameRecord - Room winner: {}, Turn: {}, Players count: {}", winnerTeam, totalTurn, players.size());
        try {
            Game game = Game.builder()
                    .startedAt(LocalDateTime.now().minusMinutes(Math.max(0, totalTurn))) // 대략적인 시작 시간
                    .endedAt(LocalDateTime.now())
                    .winnerTeam(winnerTeam)
                    .totalTurn(totalTurn)
                    .build();
            gameRepository.save(game);
            log.info("Saved Game entity: id={}", game.getId());

            for (RoomPlayer rp : players.values()) {
                log.debug("Processing stats for player: userId={}, role={}, alive={}", rp.getUserId(), rp.getRole(), rp.isAlive());

                // RoomPlayer의 userId는 String 형태의 PK이므로 Long 변환 후 조회
                try {
                    Long userPk = Long.parseLong(rp.getUserId());
                    userRepository.findById(userPk).ifPresentOrElse(user -> {
                        boolean isHumanTeam = !RoleStatus.ALIEN.name().equals(rp.getRole());
                        boolean isWin = (isHumanTeam && "HUMAN".equals(winnerTeam)) || (!isHumanTeam && "ALIEN".equals(winnerTeam));

                        try {
                            GamePlayer gp = GamePlayer.builder()
                                    .gameId(game.getId())
                                    .userId(user.getId())
                                    .role(rp.getRole())
                                    .team(isHumanTeam ? "HUMAN" : "ALIEN")
                                    .isWinner(isWin)
                                    .isAlive(rp.isAlive())
                                    .diedAtTurn(rp.isAlive() ? 0 : null)
                                    .build();
                            gamePlayerRepository.save(gp);

                            UserStats stats = userStatsRepository.findById(user.getId())
                                    .orElseGet(() -> UserStats.builder().userId(user.getId()).build());
                            
                            stats.updateStats(isHumanTeam, isWin);
                            userStatsRepository.save(stats);
                            log.info("Updated UserStats for userId: {}", user.getId());
                        } catch (Exception e) {
                            log.error("Failed to save player stats for userId: {}", user.getId(), e);
                        }
                    }, () -> log.error("User not found in DB for PK: {}. Skipping stats update.", userPk));
                } catch (NumberFormatException nfe) {
                    log.error("Invalid userId format in RoomPlayer: {}", rp.getUserId(), nfe);
                }
            }
        } catch (Exception e) {
            log.error("Error Saving Game History", e);
            throw e; // 트랜잭션 롤백을 위해 다시 던짐
        }
    }
}
