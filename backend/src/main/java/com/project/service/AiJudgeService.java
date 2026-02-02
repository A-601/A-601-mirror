package com.project.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.DeathReason;
import com.project.domain.type.MessageType;
import com.project.dto.ai.*;
import com.project.dto.game.PlayerDeathData;
import com.project.dto.game.PlayerDeathResponse;
import com.project.repository.RedisJudgeRepository;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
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

    @Value("${ai.server.url:http://localhost:8000}")
    private String aiServerUrl;

    /**
     * 유저 변론 제출 및 카운트 체크
     */
    public void submitPlea(String roomId, Integer day, Integer userId, String message) {
        log.info("📢 [AiJudge] 변론 제출 - roomId: {}, day: {}, userId: {}, message: '{}'",
                roomId, day, userId, message);

        // 0. 변론 내용 검증
        if (message == null || "변론 없음".equals(message.trim())) {
            log.warn("⚠️ [AiJudge] 변론 내용이 없음/기본값 - 빈 문자열로 대체 (userId: {})", userId);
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
        // 0. Grace Period: 네트워크 지연을 고려하여 1.5초 대기 후 집계 시작
        try {
            Thread.sleep(1500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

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

        // [Verification] 제출 수 확인 (사용자 요구사항: 반드시 인원 수 확인)
        long aliveCount = countAlivePlayers(roomId);
        long pleaCount = redisJudgeRepository.getPleaCount(roomId, day);

        if (pleaCount < aliveCount) {
            log.warn("⚠️ [AiJudge] 변론 제출 수 불일치 감지 (생존: {}, 제출: {}). 재검증 시도.", aliveCount, pleaCount);
            fillMissingPleas(roomId, day); // Retry once

            // Re-check
            pleaCount = redisJudgeRepository.getPleaCount(roomId, day);
            if (pleaCount < aliveCount) {
                log.error("💥 [AiJudge] 치명적 오류: 변론 데이터 누락 (생존: {}, 제출: {}). 부분 데이터로 진행합니다.", aliveCount, pleaCount);
                // 진행을 막을지 말지는 선택이지만, 게임 진행이 멈추는 것보다 진행하는게 나음.
            } else {
                log.info("✅ [AiJudge] 재검증 완료. (생존: {}, 제출: {})", aliveCount, pleaCount);
            }
        } else {
            log.info("✅ [AiJudge] 모든 생존자 변론 확보 확인. (생존: {}, 제출: {})", aliveCount, pleaCount);
        }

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
            // 1. 유저 정보 조회 (닉네임 매핑용)
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty()) {
                log.error("❌ [AiJudge] 방 참가자 정보 없음 - roomId: {}", roomId);
                sendBroadcast("참가자 정보를 찾을 수 없습니다.", roomId, day, "NO_PLAYER_DATA");
                return;
            }

            // 2. 변론 데이터 수집 (Redis: userId -> message Map)
            Map<Integer, String> rawPleas = redisJudgeRepository.getPleas(roomId, day);
            if (rawPleas.isEmpty()) {
                log.error("❌ [AiJudge] 변론 데이터 없음! 판결 불가.");
                sendBroadcast("변론 데이터가 없습니다.", roomId, day, "NO_PLEA_DATA");
                return;
            }

            // 3. DTO 변환 (UserId -> Nickname) 및 [FIX] 사망자 필터링
            List<JudgePleaDto> pleas = new ArrayList<>();
            for (Map.Entry<Integer, String> entry : rawPleas.entrySet()) {
                Integer uid = entry.getKey();
                String msg = entry.getValue();
                String uidStr = String.valueOf(uid);

                RoomPlayer player = players.get(uidStr);
                if (player != null) {
                    // [FIX] 사망자 변론 제외 (좀비 데이터 방지)
                    if (player.isAlive()) {
                        pleas.add(JudgePleaDto.builder()
                                .nickname(player.getNickname())
                                .message(msg)
                                .build());
                    } else {
                        log.warn("💀 [AiJudge] 사망자 변론 제외 - userId: {}, nickname: {}", uid, player.getNickname());
                    }
                } else {
                    log.warn("⚠️ [AiJudge] 변론 제출자 정보 없음 - userId: {}", uid);
                }
            }

            log.info("📋 [AiJudge] AI 전송용 변론 목록 구성 완료 - {}명 (전체 데이터: {}건)", pleas.size(), rawPleas.size());

            // 4. 요청 DTO 생성
            JudgeRequestDto requestDto = JudgeRequestDto.builder()
                    .roomId(roomId)
                    .day(day)
                    .pleas(pleas)
                    .build();

            // 5. AI 서버 호출 (Retry 로직 포함)
            JudgeResponseDto response = callAiServerWithRetry(requestDto);

            if (response == null) {
                log.error("❌ [AiJudge] AI 서버 응답 실패 (Null)");
                sendBroadcast("AI 서버 응답이 없습니다.", roomId, day, "AI_TIMEOUT");
                return;
            }

            String executionUser = response.getExecutionUser();
            log.info("📥 [AiJudge] AI 서버 응답 수신 - target: {}, confidence: {}",
                    executionUser, response.getConfidence());

            // 6. 결과 유효성 검증 (닉네임으로 대상 찾기)
            RoomPlayer targetPlayer = null;
            // 닉네임으로 유저 찾기 (순회)
            for (RoomPlayer p : players.values()) {
                if (p.getNickname().equals(executionUser)) {
                    targetPlayer = p;
                    break;
                }
            }

            // 지목된 대상이 없거나, 이미 죽은 상태라면 무효 처리
            if (targetPlayer == null || !targetPlayer.isAlive()) {
                log.error("❌ [AiJudge] 유효하지 않은 대상 지목 - Nickname: {} (존재: {}, 생존: {})",
                        executionUser,
                        targetPlayer != null,
                        false);
                sendBroadcast("유효하지 않은 대상이 지목되었습니다.", roomId, day, "INVALID_TARGET");
                return;
            }

            // 7. 결과 저장
            redisJudgeRepository.saveResult(roomId, day, response);
            log.info("💾 [AiJudge] 판결 결과 Redis 저장 완료");
            log.info("📜 [AiJudge] 판결문 요약: {}", response.getSummary());

            // 8. 결과 브로드캐스트 (AIRESULT Spec 반영)
            // {
            // "type" : "AIRESULT"
            // "executionUser" : "고요한 연구원"
            // "summary" : [ ... ]
            // }
            // Build AIRESULT message using AiResultMessageDto and send as top-level fields
            AiResultMessageDto resultDto = AiResultMessageDto.builder()
                    .executionUser(targetPlayer.getNickname())
                    .summary(response.getSummary())
                    .build();

            AiResultEnvelopeDto envelopeDto = AiResultEnvelopeDto.builder()
                    .type(MessageType.AI_RESULT)
                    .executionUser(resultDto.getExecutionUser())
                    .summary(resultDto.getSummary())
                    .build();

            // Use RoomBroadcastService to send AIRESULT
            roomBroadcastService.broadcastAiResult(roomId, envelopeDto);

            log.info("✅ [AiJudge] 판결 완료 및 전송 - Target: {}", targetPlayer.getNickname());

            // 9. 처형 로직 수행 (기존 로직 유지)
            // Redis에 사망 업데이트 반영 (isAlive = false)
            targetPlayer.setAlive(false);
            redisRoomRepository.addPlayer(roomId, targetPlayer);

            // 타겟 제거 로직 브로드캐스트 (PlayerDeath)
            PlayerDeathData deathData = PlayerDeathData.builder()
                    .userId(targetPlayer.getUserId())
                    .reason(DeathReason.EXECUTION)
                    .scenario("AI 판결문에 따라 처형되었습니다.")
                    .build();

            roomBroadcastService.broadcastPlayerDeath(roomId, PlayerDeathResponse.builder()
                    .type(MessageType.PLAYER_DEATH)
                    .data(deathData)
                    .build());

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

                org.springframework.http.ResponseEntity<JudgeResponseDto> responseEntity = restTemplate.exchange(
                        url,
                        org.springframework.http.HttpMethod.POST,
                        entity,
                        JudgeResponseDto.class);

                JudgeResponseDto response = responseEntity.getBody();

                if (response != null) {
                    log.info("✅ [AiJudge] AI 서버 응답 성공 - target: {}, confidence: {}",
                            response.getExecutionUser(),
                            response.getConfidence());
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
        // 에러 상황에서도 포맷을 맞춰주는 것이 좋음 (Spec에는 없지만 클라이언트 파싱 에러 방지)
        // 일단 기존 에러 포맷 유지하되, 타입은 AIRESULT_ERROR 등으로 할수도 있지만
        // 유저 요청에 따라 기존 FAILED 포맷 사용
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
        payload.put("type", "JUDGMENT_ERROR"); // 명확히 에러임을 표시
        payload.put("data", data);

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

    /**
     * 게임 종료 시 Redis 데이터 정리 위임
     */
    public void clearGameData(String roomId, int maxDay) {
        log.info("🧹 [AiJudge] 게임 종료 - Redis 데이터 정리 시작 (roomId: {}, maxDay: {})", roomId, maxDay);
        redisJudgeRepository.clearData(roomId, maxDay);
    }
}
