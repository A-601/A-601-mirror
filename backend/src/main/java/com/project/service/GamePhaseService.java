package com.project.service;

import com.project.domain.type.RoomPhases;
import com.project.dto.game.GamePhaseDto;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class GamePhaseService {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;

    // 각 방의 게임 상태 추적
    private final Map<String, GamePhaseState> phaseStates = new ConcurrentHashMap<>();

    // 게임 페이즈 상태 클래스
    public static class GamePhaseState {
        public RoomPhases phase;           // DAY or NIGHT
        public int turn;
        public long phaseStartTime;
        public long phaseDuration;     // 밀리초 단위
        
        public GamePhaseState(RoomPhases phase, int turn, long duration) {
            this.phase = phase;
            this.turn = turn;
            this.phaseStartTime = System.currentTimeMillis();
            this.phaseDuration = duration;
        }

        public long getRemainingTime() {
            long elapsed = System.currentTimeMillis() - phaseStartTime;
            return Math.max(0, phaseDuration - elapsed);
        }

        public boolean isPhaseEnded() {
            return getRemainingTime() <= 0;
        }
    }

    /**
     * 게임 시작 시 초기 페이즈 설정
     */
    public void initializeGamePhase(String roomId) {
        // 개발 확인을 위해 페이즈를 10초 주기로 시작
        GamePhaseState state = new GamePhaseState(RoomPhases.DAY, 1, 10000);
        phaseStates.put(roomId, state);
        broadcastPhaseUpdate(roomId, state);
        log.info("Game phase initialized for room {}: {}", roomId, state.phase);
    }

    /**
     * 페이즈 변경
     */
    public void changePhase(String roomId) {
        GamePhaseState state = phaseStates.get(roomId);
        if (state == null) {
            log.warn("Game phase state not found for room {}", roomId);
            return;
        }

        // 다음 페이즈로 변경 (단순 DAY <-> NIGHT 전환)
        RoomPhases nextPhase = RoomPhases.DAY.equals(state.phase) ? RoomPhases.NIGHT : RoomPhases.DAY;
        
        if (RoomPhases.DAY.equals(nextPhase)) {
            state.turn++;  // DAY로 돌아올 때 턴 증가
        }

        state.phase = nextPhase;
        state.phaseStartTime = System.currentTimeMillis();
        // DAY/NIGHT 모두 10초로 설정 (필요 시 실제 값으로 조정)
        state.phaseDuration = 10000;

        broadcastPhaseUpdate(roomId, state);
        log.info("Phase changed in room {}: {} (Turn {})", roomId, nextPhase, state.turn);
    }

    /**
     * 페이즈 상태 브로드캐스트
     */
    private void broadcastPhaseUpdate(String roomId, GamePhaseState state) {
        int playerCount = redisRoomRepository.getAllPlayers(roomId).size();
        
        GamePhaseDto phaseDto = GamePhaseDto.builder()
                .phase(state.phase)
                .currentTurn(state.turn)
                .currentUsers(playerCount)
                .timerEnd(state.phaseStartTime + state.phaseDuration)
                .build();

        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/game-phase",
            Map.of("data", phaseDto)
        );
    }

    /**
     * 게임 종료 시 상태 정리
     */
    public void endGamePhase(String roomId) {
        phaseStates.remove(roomId);
        log.info("Game phase ended for room {}", roomId);
    }

    /**
     * 주기적으로 페이즈 체크 및 전환 (30초마다)
     */
    @Scheduled(fixedRate = 2000) // 2초마다 체크하여 10초 주기 전환을 놓치지 않도록 한다
    public void checkAndUpdatePhases() {
        phaseStates.forEach((roomId, state) -> {
            if (state.isPhaseEnded()) {
                changePhase(roomId);
            } else {
                // 주기적으로 타이머 업데이트
                broadcastPhaseUpdate(roomId, state);
            }
        });
    }

    /**
     * 현재 페이즈 조회
     */
    public GamePhaseState getPhaseState(String roomId) {
        return phaseStates.get(roomId);
    }
}
