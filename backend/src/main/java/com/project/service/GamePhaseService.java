package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.type.RoomPhases;
import com.project.dto.game.GamePhaseMessageDto;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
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

    @Autowired @Lazy
    private ActionService actionService;

    // @Autowired @Lazy
    // private JudgeService judgeService;

    // 각 방의 게임 상태 추적
    private final Map<String, GamePhaseState> phaseStates = new ConcurrentHashMap<>();

    // 게임 페이즈 상태 클래스
    public static class GamePhaseState {
        public RoomPhases phase;           // DAY, NIGHT, DEFENSE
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
     * 게임 시작 시 초기 페이즈 설정 (DAY - 5분)
     */
    public void initializeGamePhase(String roomId) {
        // DAY 페이즈: 300초 (5분)
        GamePhaseState state = new GamePhaseState(RoomPhases.DAY, 1, 300000);
        phaseStates.put(roomId, state);
        
        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, state);
        
        broadcastPhaseUpdate(roomId, state);
        log.info("Game phase initialized for room {}: {}", roomId, state.phase);
    }

    /**
     * 페이즈 변경
     * 순서: DAY (5m) -> DEFENSE (20s) -> JUDGMENT (10s) -> NIGHT (1m) -> DAY...
     */
    public void changePhase(String roomId) {
        GamePhaseState state = phaseStates.get(roomId);
        if (state == null) {
            log.warn("Game phase state not found for room {}", roomId);
            return;
        }

        RoomPhases nextPhase;
        long duration;

        if (RoomPhases.DAY.equals(state.phase)) {
            nextPhase = RoomPhases.DEFENSE;
            duration = 20000; // 20초
        } else if (RoomPhases.DEFENSE.equals(state.phase)) {
            nextPhase = RoomPhases.JUDGMENT;
            duration = 10000; // 10초
            // TODO: 판결 로직 트리거?
        } else if (RoomPhases.JUDGMENT.equals(state.phase)) {
            nextPhase = RoomPhases.NIGHT;
            duration = 60000; // 60초 (1분)
        } else { // NIGHT -> DAY
            nextPhase = RoomPhases.DAY;
            duration = 300000; // 300초 (5분)
            state.turn++;  // DAY로 돌아올 때 턴 증가
        }

        state.phase = nextPhase;
        state.phaseStartTime = System.currentTimeMillis();
        state.phaseDuration = duration;

        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, state);
        
        broadcastPhaseUpdate(roomId, state);
        log.info("Phase changed in room {}: {} (Turn {})", roomId, nextPhase, state.turn);
    }
    
    /**
     * 특수 이벤트(밀항자 발포 등)로 인해 즉시 NIGHT로 전환
     */
    public void skipToNight(String roomId) {
        GamePhaseState state = phaseStates.get(roomId);
        if (state == null) return;

        state.phase = RoomPhases.NIGHT;
        state.phaseStartTime = System.currentTimeMillis();
        state.phaseDuration = 60000; // 60초

        updateRoomInfoPhase(roomId, state);
        broadcastPhaseUpdate(roomId, state);
        log.info("Phase force-skipped to NIGHT in room {}", roomId);
    }

    /**
     * Redis RoomInfo의 phase, currentTurn, timerEndTime 업데이트
     */
    private void updateRoomInfoPhase(String roomId, GamePhaseState state) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo != null) {
            roomInfo.setPhase(state.phase);
            roomInfo.setCurrentTurn(state.turn);
            roomInfo.setTimerEndTime(state.phaseStartTime + state.phaseDuration);
            redisRoomRepository.updateRoomInfo(roomId, roomInfo);
            log.debug("Updated room phase - roomId: {}, phase: {}, turn: {}, timerEndTime: {}",
                     roomId, state.phase, state.turn, roomInfo.getTimerEndTime());
        }
    }

    /**
     * 페이즈 상태 브로드캐스트
     */
    private void broadcastPhaseUpdate(String roomId, GamePhaseState state) {
        int playerCount = redisRoomRepository.getAllPlayers(roomId).size();
        
        GamePhaseMessageDto.GamePhaseData data = GamePhaseMessageDto.GamePhaseData.builder()
                .phase(state.phase)
                .currentTurn(state.turn)
                .currentUsers(playerCount)
                .timerEnd(state.phaseStartTime + state.phaseDuration)
                .duration(state.phaseDuration)
                .build();

        GamePhaseMessageDto phaseMsg = GamePhaseMessageDto.builder()
                .type("GAME_PHASE")
                .data(data)
                .build();
                
        messagingTemplate.convertAndSend("/topic/room/" + roomId, phaseMsg);
    }

    /**
     * 게임 종료 시 상태 정리
     */
    public void endGamePhase(String roomId) {
        phaseStates.remove(roomId);
        log.info("Game phase ended for room {}", roomId);
    }

    /**
     * 주기적으로 페이즈 체크 및 전환 (1초마다)
     */
    @Scheduled(fixedRate = 1000)    
    public void checkAndUpdatePhases() {
        phaseStates.forEach((roomId, state) -> {
            if (state.isPhaseEnded()) {
                handlePhaseEnd(roomId, state);
                changePhase(roomId);
            } else {
                // 주기적으로 타이머 업데이트 (선택 사항, 클라이언트 싱크 맞춤용)
                 // broadcastPhaseUpdate(roomId, state);
            }
        });
    }

    private void handlePhaseEnd(String roomId, GamePhaseState state) {
        log.info("Phase ended: {} in Room {}", state.phase, roomId);

        try {
            switch (state.phase) {
                case JUDGMENT:
                    // judgeService.executeJudgment(roomId);
                    break;
                case NIGHT:
                    actionService.processNightResults(roomId, state.turn);
                    break;
                default:
                    break;
            }
        } catch (Exception e) {
            log.error("Error handling phase end for room {}", roomId, e);
        }
    }

    /**
     * 현재 페이즈 조회
     */
    public GamePhaseState getPhaseState(String roomId) {
        return phaseStates.get(roomId);
    }
}
