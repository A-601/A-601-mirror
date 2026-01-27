package com.project.service;

import com.project.domain.redis.RoomDefense;
import com.project.domain.redis.RoomInfo;
import com.project.dto.game.DefenseSubmitRequest;
import com.project.dto.game.DefenseSubmitResponse;
import com.project.dto.game.DefenseSuccessDto;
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

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final AiJudgeService aiJudgeService; // AiJudgeService 주입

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
        scheduleTimeout(roomId, day, userId);
    }

    /**
     * 타임아웃 예약
     * - 5초 후 POST가 도착하지 않으면 자동으로 빈 문자열 저장
     */
    private void scheduleTimeout(String roomId, Integer day, String userId) {
        String timeoutKey = buildTimeoutKey(roomId, day, userId);

        // 이미 예약된 타임아웃이 있다면 취소
        cancelTimeout(timeoutKey);

        // 5초 후 실행될 작업 예약
        ScheduledFuture<?> future = scheduler.schedule(() -> {
            log.warn("⏰ 타임아웃 발생 - roomId: {}, day: {}, userId: {} (5초 내 POST 미도착)", roomId, day, userId);

            // 무응답 처리 (빈 문자열로 저장)
            RoomDefense emptyDefense = RoomDefense.builder()
                    .userId(userId)
                    .sttText("") // 빈 문자열 또는 "무응답"
                    .build();

            redisRoomRepository.saveDefense(roomId, day, emptyDefense);
            log.info("📝 무응답 처리 완료 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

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
        log.info("📝 AI 변론 제출 요청 - roomId: {}, day: {}, userId: {}, message: {}",
                roomId, day, userId, request.getMessage());

        // 1. 타임아웃 취소 (POST가 도착했으므로)
        String timeoutKey = buildTimeoutKey(roomId, day, userId);
        cancelTimeout(timeoutKey);

        // 2. 중복 제출 체크 (같은 게임 + 같은 day 기준 최초 1회만)
        Map<String, RoomDefense> existingDefenses = redisRoomRepository.getDefenses(roomId, day);
        if (existingDefenses != null && existingDefenses.containsKey(userId)) {
            log.warn("❌ 이미 변론을 제출했습니다 - userId: {}, day: {}", userId, day);
            return DefenseSubmitResponse.builder()
                    .roomId(roomId)
                    .day(day)
                    .submitted(false)
                    .build();
        }

        // 3. Redis에 변론 저장
        RoomDefense defense = RoomDefense.builder()
                .userId(userId)
                .sttText(request.getMessage())
                .build();

        redisRoomRepository.saveDefense(roomId, day, defense);
        log.info("✅ AI 변론 저장 완료 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

        // 4. AI 판결 서비스로 데이터 전달 및 트리거 체크 (추가된 부분)
        try {
            aiJudgeService.submitPlea(Integer.parseInt(roomId), day, Integer.parseInt(userId), request.getMessage());
        } catch (NumberFormatException e) {
            log.error("❌ RoomId or UserId parsing failed", e);
        }

        return DefenseSubmitResponse.builder()
                .roomId(roomId)
                .day(day)
                .submitted(true)
                .build();
    }
}