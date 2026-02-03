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
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import org.springframework.http.converter.StringHttpMessageConverter;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiJudgeService {

    private final RedisJudgeRepository redisJudgeRepository;
    private final RedisRoomRepository redisRoomRepository;
    // private final RestTemplate restTemplate; // Removed unused field
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final RoomBroadcastService roomBroadcastService;
    private final LiveKitService liveKitService;

    @Autowired
    @Lazy
    private GamePhaseService gamePhaseService;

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
            // 2. 현재 생존자 수 조회
            long aliveCount = countAlivePlayers(roomId);

            // 3. 현재 제출된 변론 수 조회
            long pleaCount = redisJudgeRepository.getPleaCount(roomId, day);

            log.info("📊 [AiJudge] 진행 현황 - 생존자: {}, 제출: {}/{}", aliveCount, pleaCount, aliveCount);

            // 4. 전원 제출 시 트리거 (Fast-Path)
            if (pleaCount == aliveCount && aliveCount > 0) {
                log.info("⚡ [AiJudge] 전원 제출 완료! ({}명) - 판결 요청 예약", aliveCount);
                tryTriggerJudgement(roomId, day);
            }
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
            log.debug("🔒 [AiJudge] 다른 프로세스가 판결을 진행 중입니다. - roomId: {}, day: {}", roomId, day);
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
        String topic = "/topic/room/" + roomId;

        try {
            // 1. 미제출자 자동 기권 처리
            ensureAllPleasSubmitted(roomId, day);

            // 2. 변론 데이터 수집
            Map<Integer, String> pleaMap = redisJudgeRepository.getPleas(roomId, day);
            if (pleaMap.isEmpty()) {
                log.error("❌ [AiJudge] 변론 데이터 없음! 판결 불가.");
                sendBroadcast("변론 데이터가 없습니다.", roomId, day, "NO_PLEA_DATA");
                return;
            }

            // 3. 닉네임 정보 조회 (플레이어 목록)
            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty()) {
                log.error("❌ [AiJudge] 플레이어 정보 없음! 판결 불가.");
                sendBroadcast("플레이어 정보가 없습니다.", roomId, day, "NO_PLAYER_DATA");
                return;
            }

            // 4. 요청 DTO 생성 (UserId -> Nickname 매핑)
            List<JudgePleaDto> pleaDtos = new ArrayList<>();
            for (Map.Entry<Integer, String> entry : pleaMap.entrySet()) {
                Integer uid = entry.getKey();
                String msg = entry.getValue();
                RoomPlayer player = players.get(String.valueOf(uid));

                String nickname = (player != null) ? player.getNickname() : "Unknown(" + uid + ")";
                pleaDtos.add(JudgePleaDto.builder()
                        .nickname(nickname)
                        .message(msg)
                        .build());
            }

            JudgeRequestDto requestDto = JudgeRequestDto.builder()
                    .roomId(roomId)
                    .day(day)
                    .pleas(pleaDtos)
                    .build();

            // 5. AI 서버 호출 (Retry 로직 포함)
            JudgeResponseDto response = callAiServerWithRetry(requestDto);

            if (response == null) {
                log.error("❌ [AiJudge] AI 서버 응답 실패 (Null)");
                sendBroadcast("AI 서버 응답이 없습니다.", roomId, day, "AI_TIMEOUT");
                return;
            }

            // 6. 결과 처리: 닉네임 -> UserId 확인 (유효성 검증)
            String eliminatedNickname = response.getEliminatedUserNickname();
            if (eliminatedNickname == null) {
                log.error("❌ [AiJudge] AI 응답 닉네임 누락");
                sendBroadcast("AI 응답 형식이 올바르지 않습니다.", roomId, day, "INVALID_AI_RESPONSE");
                return;
            }

            // 닉네임으로 플레이어 찾기
            RoomPlayer targetPlayer = players.values().stream()
                    .filter(p -> eliminatedNickname.equals(p.getNickname()))
                    .findFirst()
                    .orElse(null);

            if (targetPlayer == null || !targetPlayer.isAlive()) {
                log.error("❌ [AiJudge] 유효하지 않은 대상 지목 - Nickname: {} (Found: {})",
                        eliminatedNickname, (targetPlayer != null));
                sendBroadcast("유효하지 않은 대상(" + eliminatedNickname + ")이 지목되었습니다.", roomId, day,
                        "INVALID_TARGET");
                return;
            }

            // 7. 결과 저장 (Broadcast 전 저장)
            redisJudgeRepository.saveResult(roomId, day, response);
            // [추가] 사형 집행 및 승리 조건 체크
            // [Fix] Race Condition 방지: AI 호출 동안 플레이어 상태(접속 등)가 변했을 수 있으므로 다시 조회
            RoomPlayer freshTargetPlayer = redisRoomRepository.getPlayer(roomId, targetPlayer.getUserId());
            if (freshTargetPlayer != null) {
                targetPlayer = freshTargetPlayer; // 최신 상태로 갱신
            }

            targetPlayer.setAlive(false);
            redisRoomRepository.addPlayer(roomId, targetPlayer);

            // LiveKit 차단
            try {
                liveKitService.blockParticipantPubSub(roomId, targetPlayer.getNickname(), false, true);
            } catch (Exception e) {
                log.error("Failed to block LiveKit for executed user: {}", targetPlayer.getUserId());
            }

            // 사형 브로드캐스트
            String deathScenario = "AI 판결로 인해 처형되었습니다.";
            if (response.getSummary() != null && !response.getSummary().isEmpty()) {
                deathScenario = String.join(" ", response.getSummary());
            }

            PlayerDeathData deathData = PlayerDeathData.builder()
                    .userId(targetPlayer.getUserId())
                    .reason(DeathReason.EXECUTION)
                    .scenario(deathScenario)
                    .build();

            roomBroadcastService.broadcastPlayerDeath(roomId,
                    PlayerDeathResponse.builder()
                            .type(MessageType.PLAYER_DEATH)
                            .data(deathData)
                            .build());

            // 승리 조건 체크
            gamePhaseService.checkAndProcessWinCondition(roomId);

            // 8. 결과 브로드캐스트
            Map<String, Object> data = new HashMap<>();
            data.put("status", "DONE");
            data.put("roomId", roomId);
            data.put("day", day);

            // [Frontend Contract] executionUser: "기존 닉네임" (문자열)
            data.put("executionUser", targetPlayer.getNickname());

            data.put("confidence", response.getConfidence());
            data.put("summary", response.getSummary());

            data.put("issuedAt", java.time.ZonedDateTime.now()
                    .format(java.time.format.DateTimeFormatter.ISO_OFFSET_DATE_TIME));

            Map<String, Object> payload = new HashMap<>();
            payload.put("type", "AI_RESULT");
            payload.put("data", data);

            messagingTemplate.convertAndSend(topic, payload);

            log.info("✅ [AiJudge] 판결 완료 및 전송 - Target: {}(ID:{})", targetPlayer.getNickname(),
                    targetPlayer.getUserId());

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
        String baseUrl = (aiServerUrl != null && aiServerUrl.endsWith("/"))
                ? aiServerUrl.substring(0, aiServerUrl.length() - 1)
                : aiServerUrl;
        String url = baseUrl + "/api/games/judgeCreate";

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

        for (int i = 0; i <= maxRetries; i++) {
            try {
                String payload;
                try {
                    payload = objectMapper.writeValueAsString(requestDto);
                } catch (JsonProcessingException e) {
                    log.error("❌ [AiJudge] 요청 JSON 생성 실패", e);
                    return null;
                }

                // Explicitly set Charset to UTF-8
                // Headers
                HttpHeaders retryHeaders = new HttpHeaders();
                retryHeaders.setContentType(MediaType.APPLICATION_JSON);
                retryHeaders.setAccept(List.of(MediaType.APPLICATION_JSON));

                // Entity
                HttpEntity<String> retryEntity = new HttpEntity<>(payload, retryHeaders);
                log.info("📤 [AiJudge] AI 서버 요청 - URL: {}, Body: {}", url, payload);

                // Use postForEntity with a FRESH RestTemplate to avoid global config issues
                RestTemplate localRestTemplate = new RestTemplate();
                localRestTemplate.getMessageConverters()
                        .add(0, new StringHttpMessageConverter(StandardCharsets.UTF_8));

                ResponseEntity<JudgeResponseDto> response = localRestTemplate.postForEntity(
                        url,
                        retryEntity,
                        JudgeResponseDto.class);

                log.info("✅ [AiJudge] AI 서버 응답 성공 - Status: {}", response.getStatusCode());
                return response.getBody();

            } catch (org.springframework.web.client.HttpClientErrorException e) {
                log.error("❌ [AiJudge] 클라이언트 오류 (4xx) - {}", e.getMessage());
                log.error("❌ [AiJudge] 응답 본문: {}", e.getResponseBodyAsString());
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
                log.warn("⚠️ [AiJudge] AI 서버 호출 실패 (시도 {}/{}) - {}", i + 1, maxRetries + 1, e.getMessage());
                if (i == maxRetries)
                    return null;
                try {
                    Thread.sleep(500);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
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

        String topic = "/topic/room/" + roomId;
        messagingTemplate.convertAndSend(topic, payload);
    }

    private long countAlivePlayers(String roomId) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null)
            return 0;
        return players.values().stream()
                .filter(RoomPlayer::isAlive)
                .count();
    }

    private void ensureAllPleasSubmitted(String roomId, Integer day) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty()) {
            log.warn("⚠️ [AiJudge] 플레이어 목록 없음 - roomId: {}", roomId);
            return;
        }

        Map<Integer, String> submittedPleas = redisJudgeRepository.getPleas(roomId, day);
        Set<Integer> submittedUserIds = submittedPleas.keySet();

        int abstentionCount = 0;
        for (RoomPlayer player : players.values()) {
            Integer userId = Integer.parseInt(player.getUserId());
            if (player.isAlive() && !submittedUserIds.contains(userId)) {
                redisJudgeRepository.savePlea(roomId, day, userId, "기권");
                abstentionCount++;
                log.info("✅ [AiJudge] 자동 기권 처리 - userId: {}, nickname: {}", player.getUserId(), player.getNickname());
            }
        }

        if (abstentionCount > 0) {
            log.info("📝 [AiJudge] 총 {}명 자동 기권 처리 완료", abstentionCount);
        }
    }

    /**
     * 게임 종료 시 관련 데이터 정리 (락 해제 등)
     */
    public void clearGameData(String roomId, int currentTurn) {
        try {
            // 1. 현재 턴의 락 해제
            redisJudgeRepository.releaseLock(roomId, currentTurn);

            // 2. 전체 데이터 삭제 (Stale Data 방지)
            // maxDay를 넉넉하게 20일차까지 잡거나, 현재 턴까지 루프 돌림.
            // 여기서는 안전하게 20일까지 삭제 시도 (Repository 내부 로직 따름)
            redisJudgeRepository.clearData(roomId, 20);

            log.info("🧹 [AiJudge] 게임 종료 데이터 정리 완료 - roomId: {}", roomId);
        } catch (Exception e) {
            log.warn("⚠️ [AiJudge] 데이터 정리 중 오류", e);
        }
    }
}
