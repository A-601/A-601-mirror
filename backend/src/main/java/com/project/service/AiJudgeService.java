package com.project.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.DeathReason;
import com.project.domain.type.MessageType;
import com.project.dto.ai.JudgePleaDto;
import com.project.dto.ai.JudgeRequestDto;
import com.project.dto.ai.JudgeResponseDto;
import com.project.dto.socket.PlayerDeathResponse;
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
    private final RoomBroadcastService roomBroadcastService;
    private final GameService gameService;

    @Value("${ai.server.url:http://localhost:8000}")
    private String aiServerUrl;

    /**
     * 유저 변론 제출 및 카운트 체크
     */
    public void submitPlea(String roomId, Integer day, Integer userId, String message) {
        log.info("📢 [AiJudge] 변론 제출 - roomId: {}, day: {}, userId: {}, message: '{}'",
                roomId, day, userId, message);

        // 0. 변론 내용 검증
        if (message == null) {
            log.warn("⚠️ [AiJudge] 변론 내용이 null - 빈 문자열로 대체");
            message = "";
        }

        // 1. Redis에 변론 저장 (NX 성공 시에만 카운트 체크)
        boolean isNew = redisJudgeRepository.savePlea(roomId, day, userId, message);

        if (isNew) {
            log.info("✅ [AiJudge] 변론 저장 성공 (신규) - userId: {}", userId);

            // 2. 현재 생존자 수 조회 (Redis 스냅샷성 데이터)
            long aliveCount = countAlivePlayers(roomId);

            // 3. 현재 제출된 변론 수 조회
            long pleaCount = redisJudgeRepository.getPleaCount(roomId, day);

            log.info("📊 [AiJudge] 진행 현황 - 생존자: {}, 제출: {}/{}", aliveCount, pleaCount, aliveCount);

            // 타임아웃까지 대기 (전원 제출해도 즉시 진행하지 않음)
            log.info("⏳ [AiJudge] 변론 제출 완료. 타임아웃까지 대기 ({}/{}명)", pleaCount, aliveCount);
        } else {
            log.warn("⚠️ [AiJudge] 중복 제출 무시 - userId: {} (이미 제출함)", userId);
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

        // 3. 미제출자 자동 기권 처리
        log.info("🚀 [AiJudge] 락 획득 성공. 미제출자 체크 및 기권 처리.");
        fillMissingPleas(roomId, day);

        // 4. 판결 요청 실행
        log.info("🚀 [AiJudge] 판결 요청 프로세스 시작.");
        requestJudgement(roomId, day);
    }

    /**
     * 미제출자를 자동으로 빈 변론("")으로 처리
     */
    private void fillMissingPleas(String roomId, Integer day) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty()) {
            log.warn("⚠️ [AiJudge] 플레이어 정보 없음 - roomId: {}", roomId);
            return;
        }

        List<String> alivePlayerIds = players.values().stream()
                .filter(RoomPlayer::isAlive)
                .map(RoomPlayer::getUserId)
                .toList();

        log.info("📋 [AiJudge] 생존자 목록 ({}/{}명)", alivePlayerIds.size(), players.size());

        for (String userIdStr : alivePlayerIds) {
            // String을 Integer로 변환
            Integer userId = Integer.parseInt(userIdStr);
            // NX 옵션으로 이미 제출된 경우 무시됨
            boolean added = redisJudgeRepository.savePlea(roomId, day, userId, "");
            if (added) {
                log.info("⏰ [AiJudge] 미제출자 기권 처리 - userId: {}", userId);
            }
        }
    }

    /**
     * 실제 AI 서버 호출 및 결과 처리
     */
    private void requestJudgement(String roomId, Integer day) {
        log.info("🚀 [AiJudge] 판결 요청 시작 - roomId: {}, day: {}", roomId, day);

        try {
            // 1. 변론 데이터 수집
            List<JudgePleaDto> pleas = redisJudgeRepository.getPleas(roomId, day);

            log.info("📋 [AiJudge] 수집된 변론 - 총 {}건", pleas.size());
            for (JudgePleaDto plea : pleas) {
                log.info("  - userId: {}, message: '{}'", plea.getUserId(),
                        plea.getMessage() != null && plea.getMessage().length() > 50
                                ? plea.getMessage().substring(0, 50) + "..."
                                : plea.getMessage());
            }

            if (pleas.isEmpty()) {
                log.error("❌ [AiJudge] 변론 데이터 없음! 판결 불가.");
                sendBroadcast("변론 데이터가 없습니다.", roomId, day, "NO_PLEA_DATA");
                return;
            }

            // 2. 요청 DTO 생성
            JudgeRequestDto requestDto = JudgeRequestDto.builder()
                    .roomId(roomId)
                    .day(day)
                    .pleas(pleas)
                    .build();

            log.info("📤 [AiJudge] AI 서버 요청 준비 완료 - roomId: {}, day: {}, pleas: {}건",
                    roomId, day, pleas.size());

            // 3. AI 서버 호출 (Retry 로직 포함)
            JudgeResponseDto response = callAiServerWithRetry(requestDto);

            if (response == null) {
                log.error("❌ [AiJudge] AI 서버 응답 실패 (Null)");
                sendBroadcast("AI 서버 응답이 없습니다.", roomId, day, "AI_TIMEOUT");
                return;
            }

            log.info("📥 [AiJudge] AI 서버 응답 수신 - eliminatedUserId: {}, confidence: {}",
                    response.getEliminatedUserId(), response.getConfidence());

            // 4. 결과 유효성 검증 (생존 유저 지목 여부)
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            String eliminatedUserIdStr = String.valueOf(response.getEliminatedUserId());

            RoomPlayer targetPlayer = null;
            if (players != null) {
                targetPlayer = players.get(eliminatedUserIdStr);
            }

            // 지목된 대상이 없거나, 이미 죽은 상태라면 무효 처리
            if (targetPlayer == null || !targetPlayer.isAlive()) {
                log.error("❌ [AiJudge] 유효하지 않은 대상 지목 - ID: {} (존재: {}, 생존: {})",
                        eliminatedUserIdStr,
                        targetPlayer != null,
                        false);
                sendBroadcast("유효하지 않은 대상이 지목되었습니다.", roomId, day, "INVALID_TARGET");
                return;
            }

            // 5. 결과 저장 (Broadcast 전에 저장 필수)
            redisJudgeRepository.saveResult(roomId, day, response);
            log.info("💾 [AiJudge] 판결 결과 Redis 저장 완료");

            // 6. 결과 브로드캐스트 (DONE)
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

            // 타겟 제거 로직 브로드캐스트
            PlayerDeathResponse.PlayerDeathData deathData = PlayerDeathResponse.PlayerDeathData.builder()
                    .userId(eliminatedUserIdStr)
                    .reason(DeathReason.EXECUTION)
                    .scenario("AI 판결문에 따라 처형되었습니다.")
                    .build();

            roomBroadcastService.broadcastPlayerDeath(roomId, PlayerDeathResponse.builder()
                    .type(MessageType.PLAYER_DEATH)
                    .data(deathData)
                    .build());

            // Redis에 사망 업데이트 반영 (isAlive = false)
            RoomPlayer roomPlayer = redisRoomRepository.getPlayer(roomId, eliminatedUserIdStr);
            roomPlayer.setAlive(false);
            redisRoomRepository.addPlayer(roomId, roomPlayer);

            if(gameService.checkAndProcessWinCondition(roomId)) {
                return;
            }

        } catch (Exception e) {
            log.error("💥 [AiJudge] 판결 생성 중 치명적 오류", e);
            sendBroadcast("판결 생성 중 오류가 발생했습니다.", roomId, day, "SYSTEM_ERROR");
        } finally {
            // 🔑 락 해제 (성공/실패 무관하게 항상 해제)
            redisJudgeRepository.releaseLock(roomId, day);
            log.info("🔓 [AiJudge] 락 해제 완료 - roomId: {}, day: {}", roomId, day);
        }
    }

    private JudgeResponseDto callAiServerWithRetry(JudgeRequestDto requestDto) {
        String url = aiServerUrl + "/api/games/judgeCreate";
        int maxRetries = 1;

        log.info("🌐 [AiJudge] AI 서버 URL: {}", url);

        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
        headers.set("Accept", "application/json");

        try {
            String jsonBody = objectMapper.writeValueAsString(requestDto);
            log.info("📤 [AiJudge] AI 서버 요청 Body:\n{}", jsonBody);
        } catch (JsonProcessingException e) {
            log.error("❌ [AiJudge] JSON 직렬화 오류", e);
            return null;
        }

        org.springframework.http.HttpEntity<JudgeRequestDto> entity = new org.springframework.http.HttpEntity<>(
                requestDto, headers);

        for (int i = 0; i <= maxRetries; i++) {
            try {
                log.info("🔄 [AiJudge] AI 서버 호출 시도 {}/{}", i + 1, maxRetries + 1);

                // ✅ 여기만 수정!
                org.springframework.http.ResponseEntity<JudgeResponseDto> responseEntity =
                        restTemplate.exchange(
                                url,
                                org.springframework.http.HttpMethod.POST,
                                entity,
                                JudgeResponseDto.class
                        );

                JudgeResponseDto response = responseEntity.getBody();

                if (response != null) {
                    log.info("✅ [AiJudge] AI 서버 응답 성공 - eliminatedUserId: {}, confidence: {}, summary: {}",
                            response.getEliminatedUserId(),
                            response.getConfidence(),
                            response.getSummary() != null ? response.getSummary().size() + "개 항목" : "null");
                    return response;
                } else {
                    log.warn("⚠️ [AiJudge] AI 서버 응답이 null");
                }

            } catch (org.springframework.web.client.HttpClientErrorException e) {
                log.error("❌ [AiJudge] 클라이언트 오류 ({}): {}\n응답 Body: {}",
                        e.getStatusCode(),
                        e.getMessage(),
                        e.getResponseBodyAsString());
                return null;

            } catch (org.springframework.web.client.HttpServerErrorException e) {
                log.error("❌ [AiJudge] 서버 오류 ({}): {}\n응답 Body: {}",
                        e.getStatusCode(),
                        e.getMessage(),
                        e.getResponseBodyAsString());

                if (i == maxRetries) {
                    return null;
                }
                waitBeforeRetry(i);

            } catch (org.springframework.web.client.ResourceAccessException e) {
                log.error("❌ [AiJudge] 연결 오류 (시도 {}/{}): {}", i + 1, maxRetries + 1, e.getMessage());

                if (i == maxRetries) {
                    return null;
                }
                waitBeforeRetry(i);

            } catch (RestClientException e) {
                log.error("❌ [AiJudge] 알 수 없는 오류 (시도 {}/{}): {}", i + 1, maxRetries + 1, e.getMessage(), e);

                if (i == maxRetries) {
                    return null;
                }
                waitBeforeRetry(i);
            }
        }
        return null;
    }

    /**
     * 재시도 전 대기
     */
    private void waitBeforeRetry(int attemptNumber) {
        try {
            long waitTime = 500L * (attemptNumber + 1); // 0.5초, 1초, 1.5초...
            log.info("⏳ [AiJudge] {}ms 대기 후 재시도...", waitTime);
            Thread.sleep(waitTime);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            log.warn("⚠️ [AiJudge] 대기 중 인터럽트 발생");
        }
    }

    private void sendBroadcast(String message, String roomId, Integer day, String errorCode) {
        Map<String, Object> data = new HashMap<>();
        data.put("status", "FAILED");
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
