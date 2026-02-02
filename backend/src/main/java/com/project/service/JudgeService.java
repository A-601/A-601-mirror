package com.project.service;

import com.project.dto.game.DefenseSubmitRequest;
import com.project.dto.game.DefenseSubmitResponse;
import com.project.dto.game.DefenseSuccessDto;
import com.project.domain.redis.RoomPlayer;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Service;

import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.concurrent.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class JudgeService {

    private final SimpMessageSendingOperations messagingTemplate;
    private final AiJudgeService aiJudgeService; // AiJudgeService 주입
    private final GamePhaseService gamePhaseService; // [BACKEND FIX] Server Truth for Turns
    private final RedisRoomRepository redisRoomRepository; // [BACKEND FIX] Check Alive status

    // 타임아웃 처리를 위한 스케줄러
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(10);

    // 타임아웃 예약 추적 (key: roomId-day-userId, value: ScheduledFuture)
    private final Map<String, ScheduledFuture<?>> timeoutTasks = new ConcurrentHashMap<>();

    /**
     * AI 변론 제출 완료 알림 처리 (PUB)
     * - STT 변환이 완료되었음을 서버에 알림
     * - 전체 브로드캐스트
     * - 5초 타임아웃 시작
     */
    public void handleDefenseSuccess(String roomId, Integer day, String userId) {
        log.info("🎤 AI 변론 제출 완료 알림 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

        // [BACKEND FIX] 클라이언트가 잘못된 Day(예: 1)를 보낼 수 있으므로 서버 기준으로 보정
        try {
            var state = gamePhaseService.getPhaseState(roomId);
            if (state != null) {
                int serverDay = state.getCurrentTurn();
                if (day != serverDay) {
                    log.warn(
                            "⚠️ Client day mismatch in handleDefenseSuccess! Client: {}, Server: {}. Using Server Day.",
                            day, serverDay);
                    day = serverDay;
                }
            }
        } catch (Exception e) {
            log.error("Error retrieving server phase state", e);
        }

        // userId 유효성 검증
        int userIdInt;
        try {
            userIdInt = Integer.parseInt(userId);
        } catch (NumberFormatException e) {
            log.error("❌ userId 변환 실패 - userId: {}", userId, e);
            return;
        }

        // [BACKEND FIX] 사망자는 제출 알림도 불가
        try {
            var player = redisRoomRepository.getPlayer(roomId, userId);
            if (player != null && !player.isAlive()) {
                log.warn("💀 사망자는 발언/제출 알림 불가 - userId: {}", userId);
                return;
            }
        } catch (Exception e) {
            log.error("Error checking player alive status", e);
        }

        String issuedAt = ZonedDateTime.now().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);

        // 브로드캐스트 메시지 생성
        DefenseSuccessDto message = DefenseSuccessDto.builder()
                .roomId(roomId)
                .day(day)
                .userId(userId)
                .status("SUBMITTED")
                .issuedAt(issuedAt)
                .build();

        // 전체 브로드캐스트
        String topic = "/topic/game/defense/success/" + roomId + "/" + day;
        messagingTemplate.convertAndSend(topic, message);
        log.info("✅ AI 변론 제출 완료 알림 브로드캐스트 - topic: {}, userId: {}", topic, userId);

        // 5초 타임아웃 예약
        scheduleTimeout(roomId, day, userId, userIdInt);
    }

    /**
     * 타임아웃 예약
     * - 5초 후 POST가 도착하지 않으면 자동으로 빈 문자열 저장
     */
    private void scheduleTimeout(String roomId, Integer day, String userId, Integer userIdInt) {
        String timeoutKey = buildTimeoutKey(roomId, day, userId);

        // 이미 예약된 타임아웃이 있다면 취소
        cancelTimeout(timeoutKey);

        // 5초 후 실행될 작업 예약
        ScheduledFuture<?> future = scheduler.schedule(() -> {
            log.warn("⏰ 타임아웃 발생 - roomId: {}, day: {}, userId: {} (5초 내 POST 미도착)", roomId, day, userId);

            // 재확인: 이미 제출되었는지 체크 (Race condition 방지)
            try {
                // 무응답 처리 - RedisJudgeRepository에 저장 (판결 시스템과 동일한 저장소 사용)
                aiJudgeService.submitPlea(roomId, day, userIdInt, "");
                log.info("📝 무응답 처리 완료 - roomId: {}, day: {}, userId: {}", roomId, day, userId);
            } catch (Exception e) {
                log.error("❌ 타임아웃 처리 중 오류 발생 - roomId: {}, day: {}, userId: {}",
                        roomId, day, userId, e);
            }

            // 예약 제거
            timeoutTasks.remove(timeoutKey);

        }, 5, TimeUnit.SECONDS);

        // 예약 저장
        timeoutTasks.put(timeoutKey, future);
        log.info("⏲️ 타임아웃 예약 완료 - key: {}, 5초 후 실행", timeoutKey);
    }

    /**
     * 타임아웃 취소
     */
    private void cancelTimeout(String timeoutKey) {
        ScheduledFuture<?> future = timeoutTasks.remove(timeoutKey);
        if (future != null && !future.isDone()) {
            future.cancel(false);
            log.info("⏹️ 타임아웃 취소 - key: {}", timeoutKey);
        }
    }

    /**
     * 타임아웃 키 생성
     */
    private String buildTimeoutKey(String roomId, Integer day, String userId) {
        return roomId + "-" + day + "-" + userId;
    }

    /**
     * AI 변론 제출 처리 (POST)
     * - STT로 변환된 실제 변론 내용을 Redis에 저장
     * - 같은 게임 + 같은 day 기준 최초 1회만 유효
     * - 타임아웃 취소
     */
    public DefenseSubmitResponse submitDefense(String roomId, Integer day, String userId,
            DefenseSubmitRequest request) {
        log.info("📝 AI 변론 제출 요청 - roomId: {}, day: {}, userId: {}, message: '{}'",
                roomId, day, userId,
                request.getMessage() != null && request.getMessage().length() > 100
                        ? request.getMessage().substring(0, 100) + "..."
                        : request.getMessage());

        // [BACKEND FIX] 클라이언트가 잘못된 Day(예: 1)를 보낼 수 있으므로 서버 기준으로 보정
        // 단, 로직 상 이미 scheduleTimeout이 'day' 기준으로 돌고 있으므로,
        // 여기서 바로잡지 않으면 timeoutKey가 불일치하여 타임아웃이 취소되지 않을 수 있음.
        try {
            var state = gamePhaseService.getPhaseState(roomId);
            if (state != null) {
                int serverDay = state.getCurrentTurn();
                if (day != serverDay) {
                    log.warn(
                            "⚠️ Client day mismatch in submitDefense! Client: {}, Server: {}. Correcting to Server Day.",
                            day, serverDay);
                    day = serverDay;
                }
            }
        } catch (Exception e) {
            log.error("Error retrieving server phase state", e);
        }

        // [BACKEND FIX] Check if player is ALIVE
        try {
            var player = redisRoomRepository.getPlayer(roomId, userId);
            if (player != null && !player.isAlive()) {
                log.warn("💀 사망자 변론 제출 거부 - userId: {}", userId);
                return DefenseSubmitResponse.builder()
                        .roomId(roomId)
                        .day(day)
                        .submitted(false)
                        .build();
            }
        } catch (Exception e) {
            log.error("Error checking player alive status", e);
        }

        // 1. 타임아웃 취소
        String timeoutKey = buildTimeoutKey(roomId, day, userId);
        cancelTimeout(timeoutKey);

        // 2. 입력 검증
        if (request.getMessage() == null) {
            log.warn("⚠️ 변론 내용이 null - 빈 문자열로 처리");
        }

        try {
            // 3. userId를 Integer로 변환
            int userIdInt;
            try {
                userIdInt = Integer.parseInt(userId);
            } catch (NumberFormatException e) {
                log.error("❌ userId 변환 실패 - userId: {}", userId, e);
                return DefenseSubmitResponse.builder()
                        .roomId(roomId)
                        .day(day)
                        .submitted(false)
                        .build();
            }

            // 4. aiJudgeService에 위임
            // - Redis 저장
            // - 전원 제출 확인
            // - 판결 트리거
            aiJudgeService.submitPlea(roomId, day, userIdInt, request.getMessage());

            log.info("✅ AI 변론 처리 완료 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

            return DefenseSubmitResponse.builder()
                    .roomId(roomId)
                    .day(day)
                    .submitted(true)
                    .build();

        } catch (Exception e) {
            log.error("❌ AI 변론 처리 중 오류 발생 - roomId: {}, day: {}, userId: {}",
                    roomId, day, userId, e);
            return DefenseSubmitResponse.builder()
                    .roomId(roomId)
                    .day(day)
                    .submitted(false)
                    .build();
        }
    }
}