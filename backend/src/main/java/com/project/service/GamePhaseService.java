package com.project.service;

import com.project.domain.redis.RoomAction;
import com.project.domain.redis.RoomInfo;
import com.project.domain.type.DeathReason;
import com.project.domain.type.MessageType;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.RoomStatus;
import com.project.dto.game.*;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ScheduledFuture;

import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.UserStatus;
import java.util.concurrent.ConcurrentHashMap;
import java.time.Instant;
import java.util.stream.Collectors;

import static java.util.Objects.requireNonNull;

@Slf4j
@Service
@RequiredArgsConstructor
public class GamePhaseService {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final org.springframework.scheduling.TaskScheduler taskScheduler; // TaskScheduler 추가
    private final AiJudgeService aiJudgeService; // AiJudgeService 추가
    private final RoomBroadcastService roomBroadcastService;
    private final LiveKitService liveKitService;
    private final GameHistoryService gameHistoryService;
    // Game/User Repositories removed as they are moved to GameHistoryService

    // 각 방의 게임 상태 추적
    private final Map<String, GamePhaseData> phaseStates = new ConcurrentHashMap<>();

    // 판결 스케줄 태스크 추적 (Zombie Task 방지)
    private final Map<String, java.util.concurrent.ScheduledFuture<?>> judgmentTasks = new ConcurrentHashMap<>();

    // Helper: remaining time based on stored timerEnd
    private long getRemainingTime(GamePhaseData data) {
        long now = System.currentTimeMillis();
        return Math.max(0, data.getTimerEnd() - now);
    }

    private boolean isPhaseEnded(GamePhaseData data) {
        return getRemainingTime(data) <= 0;
    }

    /**
     * 게임 시작 시 초기 페이즈 설정 (DAY - 5분)
     */
    public void initializeGamePhase(String roomId) {
        // 5초 주기로 페이즈 변경 (테스트용)
        long duration = 60000;
        long now = System.currentTimeMillis();
        GamePhaseData state = GamePhaseData.builder()
                .phase(RoomPhases.DAY)
                .currentTurn(1)
                // .currentUsers(0) // Default 0
                .duration(duration)
                .timerEnd(now + duration)
                .build();
        phaseStates.put(roomId, state);

        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, state);

        broadcastPhaseUpdate(roomId, state);
        // Apply LiveKit permissions for initial phase
        applyLiveKitPermissionsForPhase(roomId, state.getPhase());

        // [AiJudge] 게임 시작 시 이전 데이터 정리 (Stale Data 방지)
        try {
            aiJudgeService.clearGameData(roomId, 20); // 20일차까지 클리어
        } catch (Exception e) {
            log.warn("Failed to clear previous game data for room {}", roomId, e);
        }

        log.info("Game phase initialized for room {}: {}", roomId, state.getPhase());
    }

    /**
     * 페이즈 변경
     * 순서: DAY (5m) -> DEFENSE (20s) -> JUDGMENT (10s) -> NIGHT (1m) -> DAY...
     */
    public void changePhase(String roomId) {
        // 게임 승리 조건 확인.
        if (checkAndProcessWinCondition(roomId)) {
            return;
        }

        GamePhaseData state = getPhaseState(roomId);
        if (state == null) {
            log.warn("Game phase state not found for room {}", roomId);
            return;
        }

        RoomPhases nextPhase;
        long duration;
        int currentTurn = state.getCurrentTurn();

        if (RoomPhases.DAY.equals(state.getPhase())) { // 변론 시간
            nextPhase = RoomPhases.DEFENSE;
            duration = 20000;
        } else if (RoomPhases.DEFENSE.equals(state.getPhase())) {
            // DEFENSE → JUDGMENT: AI 판결 처리 시간
            // - DEFENSE 페이즈 종료 후 AI 서버가 판결을 완료하고 결과를 브로드캐스트할 시간 확보
            // - 20초로 증가하여 AI 서버 처리 + 네트워크 지연 시간 충분히 확보
            nextPhase = RoomPhases.JUDGMENT;
            duration = 20000;
        } else if (RoomPhases.JUDGMENT.equals(state.getPhase())) { // 밤 시간 설정
            nextPhase = RoomPhases.NIGHT;
            duration = 60000;
        } else if (RoomPhases.NIGHT.equals(state.getPhase())) { // NIGHT 종료 -> ALIENKILL 짧은 페이즈
            nextPhase = RoomPhases.ALIENKILL;
            duration = 5000; // 10초
        } else { // ALIENKILL 또는 기타에서 낮으로 전환
            nextPhase = RoomPhases.DAY;
            currentTurn++; // DAY로 돌아올 때 턴 증가
            duration = 60000; // 1분
        }

        long now = System.currentTimeMillis();
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        int userCount = players == null ? 0 : players.size();

        // [BACKEND FIX] DEFENSE 페이즈 시작 시 프론트엔드 자동 제출 완료 대기 버퍼
        long internalDuration = duration;
        if (nextPhase == RoomPhases.DEFENSE) {
            internalDuration = 25000; // 내부: 25초, 클라이언트 표시: 20초
        }

        GamePhaseData newState = GamePhaseData.builder()
                .phase(nextPhase)
                .currentTurn(currentTurn)
                .currentUsers(userCount)
                .timerEnd(now + internalDuration)
                .duration(internalDuration)
                .build();

        // 시간 업데이트
        phaseStates.put(roomId, newState);

        // Redis RoomInfo 업데이트
        updateRoomInfoPhase(roomId, newState);

        broadcastPhaseUpdate(roomId, newState);
        applyLiveKitPermissionsForPhase(roomId, newState.getPhase());
        log.info("Phase changed in room {}: {} (Turn {})", roomId, nextPhase, newState.getCurrentTurn());

        if (RoomPhases.DEFENSE.equals(nextPhase)) {
            // [BACKEND FIX] DEFENSE 페이즈 시작 시 AI 판결 데드라인 예약
            scheduleJudgement(roomId, newState.getCurrentTurn(), newState.getDuration() + 4000);
        }
    }

    /**
     * AI 판결 데드라인 예약
     * - DEFENSE 페이즈 시작 후 지정된 시간(23초) 후 AI 판결 트리거
     */
    private void scheduleJudgement(String roomId, int day, long delayMs) {
        log.info("📅 [AiJudge] 판결 데드라인 예약 - roomId: {}, day: {}, after: {}ms", roomId, day, delayMs);
        ScheduledFuture<?> future = taskScheduler.schedule(() -> {
            try {
                log.info("⏰ [AiJudge] 데드라인 도달! 판결 트리거 시도 - roomId: {}, day: {}", roomId, day);
                aiJudgeService.tryTriggerJudgement(roomId, day);
            } catch (Exception e) {
                log.error("Failed to trigger AI judgement for room {} day {}", roomId, day, e);
            }
        }, Instant.ofEpochMilli(System.currentTimeMillis() + delayMs));

        judgmentTasks.put(roomId, future);

        checkAndProcessWinCondition(roomId);
    }

    /**
     * 예약된 판결 작업 취소
     */
    private void cancelJudgmentTask(String roomId) {
        java.util.concurrent.ScheduledFuture<?> future = judgmentTasks.remove(roomId);
        if (future != null && !future.isDone()) {
            future.cancel(false); // 실행 중인 작업은 중단하지 않음 (false)
            log.info("⏹️ [AiJudge] 예약된 판결 작업 취소 - roomId: {}", roomId);
        }
    }

    /**
     * 특수 이벤트(밀항자 발포 등)로 인해 즉시 NIGHT로 전환
     */
    public void skipToNight(String roomId) {
        GamePhaseData state = getPhaseState(roomId);
        if (state == null)
            return;

        long duration = 60000; // 60초
        long now = System.currentTimeMillis();

        GamePhaseData newState = GamePhaseData.builder()
                .phase(RoomPhases.NIGHT)
                .currentTurn(state.getCurrentTurn())
                .currentUsers(state.getCurrentUsers())
                .duration(duration)
                .timerEnd(now + duration)
                .build();

        phaseStates.put(roomId, newState);
        updateRoomInfoPhase(roomId, newState);
        broadcastPhaseUpdate(roomId, newState);

        applyLiveKitPermissionsForPhase(roomId, newState.getPhase());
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
                log.error("Failed to execute scheduled skipToNight for room {}", e.getMessage());
            }
        }, Instant.ofEpochMilli(System.currentTimeMillis() + delayMs));
    }

    /**
     * Redis RoomInfo의 phase, currentTurn, timerEndTime 업데이트
     */
    private void updateRoomInfoPhase(String roomId, GamePhaseData state) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo != null) {
            roomInfo.setPhase(state.getPhase());
            roomInfo.setCurrentTurn(state.getCurrentTurn());
            roomInfo.setTimerEndTime(state.getTimerEnd());
            redisRoomRepository.updateRoomInfo(roomId, roomInfo);
            log.debug("Updated room phase - roomId: {}, phase: {}, turn: {}, timerEndTime: {}",
                    roomId, state.getPhase(), state.getCurrentTurn(), roomInfo.getTimerEndTime());
        }
    }

    /**
     * 페이즈 상태 브로드캐스트
     */
    private void broadcastPhaseUpdate(String roomId, GamePhaseData state) {
        int playerCount = 0;
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players != null)
            playerCount = players.size();

        long sentDuration = state.getDuration();
        long sentTimerEnd = state.getTimerEnd();

        // [BACKEND FIX] DEFENSE 페이즈 클라이언트 타이머 조정
        // 백엔드 내부: 25초 대기 (프론트 자동 제출 + 네트워크 지연 고려)
        // 클라이언트 표시: 20초 (사용자에게 보이는 변론 제출 시간)
        // 조정 방법: duration과 timerEnd에서 각각 5초(buffer)를 차감하여 전송
        // 결과: 사용자는 20초 타이머를 보지만, 백엔드는 25초까지 제출을 받음
        if (RoomPhases.DEFENSE.equals(state.getPhase()) && state.getDuration() > 20000) {
            long buffer = 5000; // 프론트 자동 제출 완료 대기 버퍼
            sentDuration = state.getDuration() - buffer; // 25000 - 5000 = 20000
            sentTimerEnd = state.getTimerEnd() - buffer; // 타이머 종료 시각도 5초 앞당김
            log.debug("Broadcast adjusted duration for client - origin: {}, sent: {}", state.getDuration(),
                    sentDuration);
        }

        GamePhaseData data = GamePhaseData.builder()
                .phase(state.getPhase())
                .currentTurn(state.getCurrentTurn())
                .currentUsers(playerCount)
                .timerEnd(sentTimerEnd)
                .duration(sentDuration)
                .build();

        GamePhaseMessageDto phaseMsg = GamePhaseMessageDto.builder()
                .type("GAME_PHASE")
                .data(data)
                .build();

        messagingTemplate.convertAndSend("/topic/room/" + roomId, phaseMsg);
    }

    // liveKit 화면 처리
    private void applyLiveKitPermissionsForPhase(String roomId, RoomPhases phase) {
        try {
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty())
                return;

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
                    boolean ok = liveKitService.blockParticipantPubSub(roomId, p.getNickname(), canPublish,
                            canSubscribe);
                    log.debug("Applied LiveKit perms for {} in room {} -> pub:{}, sub:{} result:{}", p.getUserId(),
                            roomId, canPublish, canSubscribe, ok);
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
        cancelJudgmentTask(roomId); // 예약된 판결 작업 취소
        log.info("Game phase ended for room {}", roomId);
    }

    /**
     * 페이즈 종료 처리
     */
    private void handlePhaseEnd(String roomId, GamePhaseData state) {
        // NIGHT 페이즈가 끝났을 때만 결과 처리
        if (RoomPhases.NIGHT.equals(state.getPhase())) {
            processNightResults(roomId, state.getCurrentTurn());
        }
    }

    /**
     * 주기적으로 페이즈 체크 및 전환 (1초마다)
     */
    @Scheduled(fixedRate = 1000)
    public void checkAndUpdatePhases() {
        phaseStates.forEach((roomId, state) -> {
            if (isPhaseEnded(state)) {
                handlePhaseEnd(roomId, state);
                changePhase(roomId);
            }
        });
    }

    /**
     * 현재 페이즈 조회
     */
    public GamePhaseData getPhaseState(String roomId) {
        // Prefer RoomInfo as the source of truth
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            return phaseStates.get(roomId);
        }

        long now = System.currentTimeMillis();
        long timerEnd = roomInfo.getTimerEndTime();
        long remaining = Math.max(0, timerEnd - now);
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        int userCount = players == null ? 0 : players.size();

        GamePhaseData state = GamePhaseData.builder()
                .phase(roomInfo.getPhase())
                .currentTurn(roomInfo.getCurrentTurn())
                .currentUsers(userCount)
                .timerEnd(timerEnd)
                .duration(remaining)
                .build();

        // keep cache in sync
        phaseStates.put(roomId, state);
        return state;
    }

    /**
     * 승리 조건을 검사하고 게임을 종료 처리합니다.
     * 
     * @return 게임이 종료되었으면 true, 아니면 false
     */
    public boolean checkAndProcessWinCondition(String roomId) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty())
            return false;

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
            List<GameOverUserDto> resultUserList = players.values().stream()
                    .map(p -> GameOverUserDto.builder()
                            .userId(p.getUserId())
                            .nickName(p.getNickname())
                            .role(p.getRole()) // 실제 배정되었던 역할(Alien, Human...)
                            .build())
                    .collect(Collectors.toList());

            // 2. Broadcast Game Over (게임 종료 메시지 전송)
            GameOverResponse response = GameOverResponse.builder()
                    .type(MessageType.GAME_OVER)
                    .data(GameOverData.builder()
                            .winnerTeam(winner)
                            .userList(resultUserList) // Populate with actual user list
                            .build())
                    .build();

            // RoomBroadcastService에 broadcastGameOver 추가됨
            roomBroadcastService.broadcastGameOver(roomId, response);

            // [추가] DB에 게임 결과 및 승리 데이터 저장
            try {
                int finalTurn = (roomInfo != null) ? roomInfo.getCurrentTurn() : 0;
                // GameHistoryService를 통해 트랜잭션 처리된 저장 로직 호출
                gameHistoryService.saveGameRecord(winner, players, finalTurn);
            } catch (Exception e) {
                log.error("Failed to save game record for room {}", roomId, e);
            }

            // [AiJudge] 게임 종료 시 Redis 데이터 정리 (판결 충돌 방지)
            int currentTurn = (roomInfo != null) ? roomInfo.getCurrentTurn() : 20;
            aiJudgeService.clearGameData(roomId, currentTurn);

            // --- 게임 결과 전송 완료: 이제 연결 끊긴(OFFLINE) 유저들을 방에서 정리합니다 ---
            List<String> disconnectedIds = players.values().stream()
                    .filter(p -> p.getStatus() == UserStatus.OFFLINE || p.getSocketSessionId() == null)
                    .map(RoomPlayer::getUserId)
                    .toList();

            if (!disconnectedIds.isEmpty()) {
                // leaveRoom 로직을 재사용하여 일관된 정리/호스트 위임/브로드캐스트 처리
                for (String discId : disconnectedIds) {
                    try {
                        roomBroadcastService.removePlayerFromRoom(roomId, discId);
                        log.info("게임 결과 후 연결 끊긴 사용자 처리(removePlayerFromRoom) - roomId: {}, removedUserId: {}", roomId,
                                discId);
                    } catch (Exception e) {
                        log.warn("Failed to remove disconnected user - roomId: {}, userId: {}", roomId, discId, e);
                    }
                }

                // 최신 플레이어 목록 갱신
                players = redisRoomRepository.getAllPlayers(roomId);
            }

            // 2. 타이머 종료
            endGamePhase(roomId);
            
            // 3. Redis 플레이어 상태 초기화 및 게임 준비 상태로 변경
            resetGameForNextRound(roomId, players);

            return true;
        }

        return false;
    }

    /**
     * 다음 라운드를 위해 Redis 상의 게임 상태 및 플레이어 정보를 초기화합니다.
     */
    private void resetGameForNextRound(String roomId, Map<String, RoomPlayer> players) {
        // 모든 유저 Ready 상태 해제 및 초기화
        for (RoomPlayer p : requireNonNull(players).values()) {
            p.setReady(false);
            p.setAlive(true); // 다음 게임을 위해 생존 상태 초기화
            p.setRole(null); // 역할 초기화
            p.setHasUsedSkill(false); // 스킬 사용 초기화
            redisRoomRepository.addPlayer(roomId, p);
        }

        // LiveKit 권한 복구(Unmute)
        for (RoomPlayer p : players.values()) {
            try {
                boolean ok = liveKitService.blockParticipantPubSub(roomId, p.getNickname(), true, true);
                log.info("Restored LiveKit perms for {} in room {} -> pub:true, sub:true result:{}", p.getUserId(),
                        roomId, ok);
            } catch (Exception e) {
                log.error("Failed to restore LiveKit perms for player {} in room {}", p.getUserId(), roomId, e);
            }
        }

        // Update Game Status (방 준비 상태 갱신 전송)
        roomBroadcastService.updateGameStatus(roomId);
    }

    /**
     * 밤 페이즈 종료 후 결과 처리
     * - 외계인 투표 집계 -> 타겟 선정
     * - 엔지니어 방어 확인
     * - 결과 적용 (사망/생존)
     */
    public void processNightResults(String roomId, int turn) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null)
            return;

        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, turn);
        if (actions == null)
            actions = new HashMap<>();

        // 1. 외계인 타겟 선정 (간단한 합의 규칙)
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        long aliveAlienCount = 0;
        if (allPlayers != null) {
            aliveAlienCount = allPlayers.values().stream()
                    .filter(p -> p.isAlive() && RoleStatus.ALIEN.name().equals(p.getRole()))
                    .count();
        }

        // 살아있는 외계인들의 액션만 취합
        List<RoomAction> alienActions = actions.values().stream()
                .filter(a -> RoleStatus.ALIEN.name().equals(a.getRole()) && a.getTargetUserId() != null)
                .filter(a -> {
                    if (allPlayers == null)
                        return false;
                    RoomPlayer ap = allPlayers.get(a.getUserId());
                    return ap != null && ap.isAlive() && RoleStatus.ALIEN.name().equals(ap.getRole());
                })
                .toList();

        String alienTargetId = null;
        if (aliveAlienCount != 0 && !alienActions.isEmpty()) {
            if (aliveAlienCount == 1) {
                // 한 명 남은 외계인의 한 표가 유효
                alienTargetId = alienActions.get(0).getTargetUserId();
            } else {
                // 여러 외계인: 모든 살아있는 외계인이 투표했고, 모두 같은 대상을 골랐을 때만 사망
                String firstTarget = alienActions.get(0).getTargetUserId();
                boolean unanimous = alienActions.size() == aliveAlienCount && alienActions.stream()
                        .allMatch(a -> firstTarget.equals(a.getTargetUserId()));
                if (unanimous)
                    alienTargetId = firstTarget;
            }
        }

        // 2. 시스템 엔지니어 방어 타겟 확인
        String shieldTargetId = actions.values().stream()
                .filter(a -> RoleStatus.SYSTEM_ENGINEER.name().equals(a.getRole()))
                .map(RoomAction::getTargetUserId)
                .findFirst()
                .orElse(null);

        // 3. 결과 판정
        String victimId = null;
        String scenario = "평화로운 밤이 지나갔습니다.";

        if (alienTargetId != null) {
            if (alienTargetId.equals(shieldTargetId)) {
                scenario = "외계인의 습격이 있었으나, 누군가의 도움으로 생존했습니다.";
                log.info("Shield success in room {} for user {}", roomId, alienTargetId);
            } else {
                victimId = alienTargetId;
                scenario = "지난 밤, 외계인에게 습격당해 사망자가 발생했습니다.";
            }
        }

        // 4. 사망 처리 및 브로드캐스트
        if (victimId != null) {
            RoomPlayer victim = redisRoomRepository.getPlayer(roomId, victimId);
            if (victim != null && victim.isAlive()) {
                victim.setAlive(false);
                redisRoomRepository.addPlayer(roomId, victim); // 상태 저장

                // Block LiveKit pub/sub for the victim
                try {
                    boolean ok = liveKitService.blockParticipantPubSub(roomId, victim.getNickname(), false, true);
                    log.info("LiveKit block for night-victim {} in room {} => {}", victimId, roomId, ok);
                } catch (Exception e) {
                    log.error("Error blocking LiveKit participant for night victim {}", victimId, e);
                }

                PlayerDeathData deathData = PlayerDeathData.builder()
                        .userId(victimId)
                        .reason(DeathReason.ALIENKILL)
                        .scenario(scenario)
                        .build();

                roomBroadcastService.broadcastPlayerDeath(roomId,
                        PlayerDeathResponse.builder()
                                .type(MessageType.PLAYER_DEATH)
                                .data(deathData)
                                .build());

                // 승리 조건 체크
                checkAndProcessWinCondition(roomId);
            }
        } else {
            // 아무도 죽지 않았을 때도 알림 전송 (userId = null)
            PlayerDeathData deathData = PlayerDeathData.builder()
                    .userId(null)
                    .reason(null)
                    .scenario(scenario)
                    .build();

            roomBroadcastService.broadcastPlayerDeath(roomId,
                    PlayerDeathResponse.builder()
                            .type(MessageType.PLAYER_DEATH)
                            .data(deathData)
                            .build());
        }
    }


}
