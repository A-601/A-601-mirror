package com.project.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.dto.ai.JudgePleaDto;
import com.project.dto.ai.JudgeRequestDto;
import com.project.dto.ai.JudgeResponseDto;
import com.project.repository.RedisJudgeRepository;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiJudgeService {

    private final RedisJudgeRepository redisJudgeRepository;
    private final RedisRoomRepository redisRoomRepository;
    private final RestTemplate restTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper; // JSON 변환용 (디버깅/로그)

    @Value("${ai.server.url:http://localhost:8000}")
    private String aiServerUrl;

    /**
     * 유저 변론 제출 및 카운트 체크
     */
    public void submitPlea(String roomId, Integer day, Integer userId, String message) {
        log.info("📢 [AiJudge] 변론 제출 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

        // 1. Redis에 변론 저장 (NX 성공 시에만 카운트 체크)
        boolean isNew = redisJudgeRepository.savePlea(roomId, day, userId, message);

        if (isNew) {
            // 2. 현재 생존자 수 조회 (Redis 스냅샷성 데이터)
            long aliveCount = countAlivePlayers(String.valueOf(roomId));

            // 3. 현재 제출된 변론 수 조회
            long pleaCount = redisJudgeRepository.getPleaCount(roomId, day);

            log.info("📊 [AiJudge] 진행 현황 - 생존자: {}, 제출: {}", aliveCount, pleaCount);

            // 4. 전원 제출 시 트리거 (Fast-Path: 정확히 일치할 때만)
            if (pleaCount == aliveCount && aliveCount > 0) {
                log.info("⚡ [AiJudge] 전원 제출 완료! ({}명) - 판결 트리거 시도", aliveCount);
                tryTriggerJudgement(roomId, day);
            }
        }
    }

    /**
     * 판결 프로세스 트리거(중복 방지 포함)
     */
    public void tryTriggerJudgement(String roomId, Integer day) {
        // 1. 이미 결과가 있는지 확인 (멱등성)
        if (redisJudgeRepository.getResult(roomId, day) != null) {
            log.warn("⚠️ [AiJudge] 이미 판결 결과가 존재합니다. 트리거 중단. - roomId: {}, day: {}", roomId, day);
            return;
        }

        // 2. 분산 락 시도 (단일 실행 보장)
        Boolean locked = redisJudgeRepository.tryLock(roomId, day);
        if (Boolean.FALSE.equals(locked)) {
            log.info("🔒 [AiJudge] 다른 프로세스가 판결을 진행 중입니다. - roomId: {}, day: {}", roomId, day);
            return;
        }

        // 3. 판결 요청 실행
        log.info("🚀 [AiJudge] 락 획득 성공. 판결 요청 프로세스 시작.");
        requestJudgement(roomId, day);
    }

    /**
     * 실제 AI 서버 호출 및 결과 처리
     */
    private void requestJudgement(String roomId, Integer day) {
        String topic = "/topic/rooms/" + roomId + "/judge/" + day;

        try {
            // 1. 변론 데이터 수집
            List<JudgePleaDto> pleas = redisJudgeRepository.getPleas(roomId, day);
            if (pleas.isEmpty()) {
                log.error("❌ [AiJudge] 변론 데이터 없음! 판결 불가.");
                sendBroadcast(topic, "FAILED", "변론 데이터가 없습니다.", roomId, day, "NO_PLEA_DATA");
                return;
            }

            // 2. 요청 DTO 생성
            JudgeRequestDto requestDto = JudgeRequestDto.builder()
                    .roomId(roomId)
                    .day(day)
                    .pleas(pleas)
                    .build();

            // 3. AI 서버 호출 (Retry 로직 포함)
            JudgeResponseDto response = callAiServerWithRetry(requestDto);

            if (response == null) {
                log.error("❌ [AiJudge] AI 서버 응답 실패 (Null)");
                sendBroadcast(topic, "FAILED", "AI 서버 응답이 없습니다.", roomId, day, "AI_TIMEOUT");
                return;
            }

            // 4. 결과 유효성 검증 (생존 유저 지목 여부)
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(String.valueOf(roomId));
            String eliminatedUserIdStr = String.valueOf(response.getEliminatedUserId());

            RoomPlayer targetPlayer = null;
            if (players != null) {
                targetPlayer = players.get(eliminatedUserIdStr);
            }

            // 지목된 대상이 없거나, 이미 죽은 상태라면 무효 처리
            if (targetPlayer == null || !targetPlayer.isAlive()) {
                log.error("❌ [AiJudge] 유효하지 않은 대상 지목 - ID: {} (Alive: {})",
                        eliminatedUserIdStr, (targetPlayer != null));
                sendBroadcast(topic, "FAILED", "유효하지 않은 대상이 지목되었습니다.", roomId, day, "INVALID_TARGET");
                return;
            }

            // 5. 결과 저장 (Broadcast 전에 저장 필수)
            redisJudgeRepository.saveResult(roomId, day, response);

            // 결과 브로드캐스트 (DONE)
            Map<String, Object> data = new HashMap<>();
            data.put("status", "DONE");
            data.put("roomId", roomId);
            data.put("day", day);

            // eliminatedUser 객체 생성
            Map<String, Object> eliminatedUser = new HashMap<>();
            eliminatedUser.put("userId", response.getEliminatedUserId());
            eliminatedUser.put("nickname", targetPlayer.getNickname());
            data.put("eliminatedUser", eliminatedUser);

            data.put("confidence", response.getConfidence());
            data.put("summary", response.getSummary());

            data.put("issuedAt", java.time.ZonedDateTime.now()
                    .format(java.time.format.DateTimeFormatter.ISO_OFFSET_DATE_TIME));

            // 공통 포맷으로 포장 { type: "JUDGMENT", data: { ... } }
            Map<String, Object> payload = new HashMap<>();
            payload.put("type", "JUDGMENT");
            payload.put("data", data);

            // 수정된 토픽: /topic/room/{roomId}
            String roomTopic = "/topic/room/" + roomId;
            messagingTemplate.convertAndSend(roomTopic, payload);

            log.info("✅ [AiJudge] 판결 완료 및 전송 - Target: {}({})", targetPlayer.getNickname(),
                    response.getEliminatedUserId());

        } catch (Exception e) {
            log.error("💥 [AiJudge] 판결 생성 중 치명적 오류", e);
            sendBroadcast(topic, "FAILED", "판결 생성 중 오류가 발생했습니다.", roomId, day, "SYSTEM_ERROR");
        }
    }

    private JudgeResponseDto callAiServerWithRetry(JudgeRequestDto requestDto) {
        String url = aiServerUrl + "/api/games/judgeCreate";
        int maxRetries = 1;

        for (int i = 0; i <= maxRetries; i++) {
            try {
                return restTemplate.postForObject(url, requestDto, JudgeResponseDto.class);
            } catch (org.springframework.web.client.HttpClientErrorException e) {
                // 4xx 에러 (Bad Request 등)는 재시도해도 소용없으므로 즉시 중단
                log.error("❌ [AiJudge] 클라이언트 오류 (4xx) - {}", e.getMessage());
                return null;
            } catch (RestClientException e) {
                // 5xx, Timeout 등은 재시도
                log.warn("⚠️ [AiJudge] AI 서버 호출 실패 (시도 {}/{}) - {}", i + 1, maxRetries + 1, e.getMessage());
                if (i == maxRetries)
                    return null;
                try {
                    Thread.sleep(500); // 0.5초 대기
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    return null;
                }
            }
        }
        return null;
    }

    private void sendBroadcast(String topic, String status, String message, String roomId, Integer day,
            String errorCode) {
        Map<String, Object> data = new HashMap<>();
        data.put("status", status);
        data.put("roomId", roomId);
        data.put("day", day);
        if (errorCode != null)
            data.put("errorCode", errorCode);
        if (message != null)
            data.put("message", message);
        data.put("issuedAt", java.time.ZonedDateTime.now()
                .format(java.time.format.DateTimeFormatter.ISO_OFFSET_DATE_TIME));

        Map<String, Object> payload = new HashMap<>();
        payload.put("type", "JUDGMENT");
        payload.put("data", data);

        // 수정된 토픽: /topic/room/{roomId}
        String roomTopic = "/topic/room/" + roomId;
        messagingTemplate.convertAndSend(roomTopic, payload);
    }

    private long countAlivePlayers(String roomId) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null)
            return 0;
        return players.values().stream()
                .filter(RoomPlayer::isAlive)
                .count();
    }
}
