package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.type.RoomPhases;
import com.project.dto.game.GamePhaseMessageDto;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Map;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import java.util.concurrent.ConcurrentHashMap;
import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class GamePhaseService {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final org.springframework.scheduling.TaskScheduler taskScheduler; // TaskScheduler 추가
    private final AiJudgeService aiJudgeService; // AiJudgeService 추가
    private final LiveKitService liveKitService;

    @Autowired
    @Lazy
    private ActionService actionService;


    // 각 방의 게임 상태 추적
    private final Map<String, GamePhaseState> phaseStates = new ConcurrentHashMap<>();

    // 게임 페이즈 상태 클래스
    public static class GamePhaseState {
        public RoomPhases phase; // DAY, NIGHT, DEFENSE
        public int turn;
        public long phaseStartTime;
        public long phaseDuration; // 밀리초 단위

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
        // 5초 주기로 페이즈 변경 (테스트용)
        GamePhaseState state = new GamePhaseState(RoomPhases.DAY, 1, 300000);
        phaseStates.put(roomId, state);

        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, state);

        broadcastPhaseUpdate(roomId, state);
        // Apply LiveKit permissions for initial phase
        applyLiveKitPermissionsForPhase(roomId, state.phase);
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

        if (RoomPhases.DAY.equals(state.phase)) { // 변론 시간 
            nextPhase = RoomPhases.DEFENSE;
            duration = 20000; 
        } else if (RoomPhases.DEFENSE.equals(state.phase)) { // 판결 시간
            nextPhase = RoomPhases.JUDGMENT;
            duration = 10000;
        } else if (RoomPhases.JUDGMENT.equals(state.phase)) {  // 밤 시간 설정
            nextPhase = RoomPhases.NIGHT;
            duration = 60000; 
        } else { // 낮 시간 설정
            nextPhase = RoomPhases.DAY;
            state.turn++; // DAY로 돌아올 때 턴 증가
            duration = 300000; // 5분
        }

        state.phase = nextPhase;
        state.phaseStartTime = System.currentTimeMillis();
        // 수정: 위 조건문에서 설정한 duration을 그대로 사용하도록 변경
        state.phaseDuration = duration;

        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, state);

        broadcastPhaseUpdate(roomId, state);
        // Apply LiveKit permissions whenever phase changes (only DAY/NIGHT matter)
        applyLiveKitPermissionsForPhase(roomId, state.phase);
        log.info("Phase changed in room {}: {} (Turn {})", roomId, nextPhase, state.turn);

        // [AI Judge] 변론 페이즈 시작 시 데드라인 트리거 예약
        if (RoomPhases.DEFENSE.equals(nextPhase)) {
            scheduleJudgement(roomId, state.turn, state.phaseDuration);
        }
    }

    /**
     * AI 판결 데드라인 예약
     */
    private void scheduleJudgement(String roomId, int day, long delayMs) {
        log.info("📅 [AiJudge] 판결 데드라인 예약 - roomId: {}, day: {}, after: {}ms", roomId, day, delayMs);

        taskScheduler.schedule(() -> {
            try {
                log.info("⏰ [AiJudge] 데드라인 도달! 판결 트리거 시도 - roomId: {}, day: {}", roomId, day);
                aiJudgeService.tryTriggerJudgement(roomId, day);
            } catch (Exception e) {
                log.error("💥 [AiJudge] 데드라인 트리거 실패", e);
            }
        }, Instant.ofEpochMilli(System.currentTimeMillis() + delayMs));
    }

    /**
     * 특수 이벤트(밀항자 발포 등)로 인해 즉시 NIGHT로 전환
     */
    public void skipToNight(String roomId) {
        GamePhaseState state = phaseStates.get(roomId);
        if (state == null)
            return;

        state.phase = RoomPhases.NIGHT;
        state.phaseStartTime = System.currentTimeMillis();
        state.phaseDuration = 60000; // 60초

        updateRoomInfoPhase(roomId, state);
        broadcastPhaseUpdate(roomId, state);
        // Apply LiveKit permissions for NIGHT
        applyLiveKitPermissionsForPhase(roomId, state.phase);
        log.info("Phase force-skipped to NIGHT in room {}", roomId);
    }

    /**
     * 특수 이벤트로 인해 NIGHT로 전환을 예약(딜레이)
     */
    public void scheduleSkipToNight(String roomId, long delayMs) {
        log.info("Scheduling skip to NIGHT for room {} after {}ms", roomId, delayMs);
        taskScheduler.schedule(() -> {
            try {
                skipToNight(roomId);
            } catch (Exception e) {
                log.error("Failed to execute scheduled skipToNight for room {}", e);
            }
        }, Instant.ofEpochMilli(System.currentTimeMillis() + delayMs));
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
     * Apply LiveKit pub/sub permissions for all players in a room according to rules:
     * - Citizens (non-ALIEN): DAY -> pub:true, sub:true ; NIGHT -> pub:false, sub:false
     * - Aliens: DAY/NIGHT -> pub:true, sub:true
     * - Dead players: DAY/NIGHT -> pub:false, sub:true
     */
    private void applyLiveKitPermissionsForPhase(String roomId, RoomPhases phase) {
        try {
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty()) return;

            for (RoomPlayer p : players.values()) {
                boolean canPublish;
                boolean canSubscribe;

                if (!p.isAlive()) {
                    // Dead: publish disabled, subscribe enabled (both day/night)
                    canPublish = false;
                    canSubscribe = true;
                } else {
                    // Alive players: publish always enabled
                    canPublish = true;
                    boolean isAlien = RoleStatus.ALIEN.name().equals(p.getRole());
                    if (RoomPhases.DAY.equals(phase)) {
                        // Day: everyone can subscribe
                        canSubscribe = true;
                    } else {
                        // Night: only aliens can subscribe
                        canSubscribe = isAlien;
                    }
                }

                try {
                    boolean ok = liveKitService.blockParticipantPubSub(roomId, p.getNickname(), canPublish, canSubscribe);
                    // log.debug("Applied LiveKit perms for {} in room {} -> pub:{}, sub:{} result:{}", p.getUserId(), roomId, canPublish, canSubscribe, ok);
                } catch (Exception e) {
                    log.error("Failed to apply LiveKit perms for player {} in room {}", p.getUserId(), roomId, e);
                }
            }
        } catch (Exception e) {
            log.error("Error while applying LiveKit permissions for room {}", roomId, e);
        }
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
