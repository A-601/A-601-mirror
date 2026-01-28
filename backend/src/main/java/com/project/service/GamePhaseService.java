package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.type.MessageType;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.RoomStatus;
import com.project.dto.game.GamePhaseMessageDto;
import com.project.dto.socket.GameOverResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import java.util.concurrent.ConcurrentHashMap;
import java.time.Instant;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class GamePhaseService {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final org.springframework.scheduling.TaskScheduler taskScheduler; // TaskScheduler 추가
    private final AiJudgeService aiJudgeService; // AiJudgeService 추가
    private final LiveKitService liveKitService;
    private final RoomBroadcastService roomBroadcastService;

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
        GamePhaseState state = new GamePhaseState(RoomPhases.DAY, 1, 60000);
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
        // 게임 승리 조건 확인.
        if(checkAndProcessWinCondition(roomId)) {
            return;
        }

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
            duration = 60000; // 5분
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

        if(checkAndProcessWinCondition(roomId)) {
            return;
        }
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

    /**
     * 승리 조건을 검사하고 게임을 종료 처리합니다.
     * @return 게임이 종료되었으면 true, 아니면 false
     */
    public boolean checkAndProcessWinCondition(String roomId) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty()) return false;

        long alienCount = players.values().stream()
                .filter(p -> p.isAlive() && RoleStatus.ALIEN.name().equals(p.getRole()))
                .count();
        long humanCount = players.values().stream()
                .filter(p -> p.isAlive() && !RoleStatus.ALIEN.name().equals(p.getRole()))
                .count();

        boolean gameOver = false;
        String winner = "";

        // 1. 인간 진영 승리: 모든 외계인 사망
        if (alienCount == 0) {
            gameOver = true;
            winner = "HUMAN";
        }
        // 2. 외계인 진영 승리: 외계인 수 >= 인간 수
        else if (alienCount >= humanCount) {
            gameOver = true;
            winner = "ALIEN";
        }

        if (gameOver) {
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            if (roomInfo != null) {
                roomInfo.setStatus(RoomStatus.WAITING); // FINISHED -> WAITING으로 변경
                redisRoomRepository.saveRoomInfo(roomId, roomInfo);
            }

            // 1. Convert RoomPlayer -> GameOverData.GameOverUserDto
            List<GameOverResponse.GameOverUserDto> resultUserList = players.values().stream()
                    .map(p -> GameOverResponse.GameOverUserDto.builder()
                            .userId(p.getUserId())
                            .nickName(p.getNickname())
                            .role(p.getRole()) // 실제 배정되었던 역할(Alien, Human...)
                            .build())
                    .collect(Collectors.toList());

            // 2. Broadcast Game Over (게임 종료 메시지 전송)
            GameOverResponse response = GameOverResponse.builder()
                    .type(MessageType.GAME_OVER)
                    .data(GameOverResponse.GameOverData.builder()
                            .winnerTeam(winner)
                            .userList(resultUserList) // Populate with actual user list
                            .build())
                    .build();

            // RoomBroadcastService에 broadcastGameOver 추가됨
            roomBroadcastService.broadcastGameOver(roomId, response);

            // 2. 타이머 종료
            endGamePhase(roomId);

            // 3. 모든 유저 Ready 상태 해제 및 LiveKit 권한 복구(Unmute)
            for (RoomPlayer p : players.values()) {
                p.setReady(false);
                p.setAlive(true); // 다음 게임을 위해 생존 상태 초기화
                p.setRole(null); // 역할 초기화
                p.setHasUsedSkill(false); // 스킬 사용 초기화
                redisRoomRepository.addPlayer(roomId, p);
            }

            // 4. Restore LiveKit permissions for all participants (publish/subscribe enabled)
            for (RoomPlayer p : players.values()) {
                try {
                    boolean ok = liveKitService.blockParticipantPubSub(roomId, p.getNickname(), true, true);
                    log.info("Restored LiveKit perms for {} in room {} -> pub:true, sub:true result:{}", p.getUserId(), roomId, ok);
                } catch (Exception e) {
                    log.error("Failed to restore LiveKit perms for player {} in room {}", p.getUserId(), roomId, e);
                }
            }

            // 5. Update Game Status (방 준비 상태 갱신 전송)
            roomBroadcastService.updateGameStatus(roomId, RoomStatus.WAITING.name());

            return true;
        }

        return false;
    }
}
