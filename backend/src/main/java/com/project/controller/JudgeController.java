package com.project.controller;

import com.project.common.auth.CustomUserDetails;
import com.project.dto.game.DefenseSubmitRequest;
import com.project.dto.game.DefenseSubmitResponse;
import com.project.service.JudgeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.*;

@Slf4j
@Controller
@RequiredArgsConstructor
@Tag(name = "Judge", description = "AI Judge Defense System")
public class JudgeController {

    private final JudgeService judgeService;

    /**
     * AI 변론 제출 완료 알림 (PUB)
     * /app/game/defense/success/{roomId}/{day}
     *
     * - STT 처리 완료를 서버에 알림
     * - 5초 타임아웃 시작 (5초 내 POST 미도착 시 무응답 처리)
     */
    @MessageMapping("/game/defense/success/{roomId}/{day}")
    public void defenseSuccess(@DestinationVariable String roomId,
                               @DestinationVariable Integer day,
                               SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            log.info("🎤 AI 변론 제출 완료 알림 수신 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

            if (userId == null || "unknown_user".equals(userId)) {
                log.warn("❌ User authentication failed - userId: {}", userId);
                return;
            }

            judgeService.handleDefenseSuccess(roomId, day, userId);

        } catch (Exception e) {
            log.error("❌ AI 변론 제출 완료 알림 처리 중 오류 - roomId: {}, day: {}", roomId, day, e);
        }
    }

    /**
     * 실제 AI 변론 제출 (POST)
     * POST /games/defenses/submit/{roomId}/{day}
     *
     * - STT로 변환된 실제 변론 텍스트를 서버로 전달
     * - 같은 게임 + 같은 day 기준 최초 1회만 유효
     * - Redis에 저장
     */
    @Operation(summary = "AI 변론 제출")
    @PostMapping("/games/defenses/submit/{roomId}/{day}")
    @ResponseBody
    public ResponseEntity<DefenseSubmitResponse> submitDefense(
            @PathVariable String roomId,
            @PathVariable Integer day,
            @RequestBody DefenseSubmitRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        try {
            String userId = String.valueOf(userDetails.getUser().getId());
            log.info("📝 AI 변론 제출 수신 - roomId: {}, day: {}, userId: {}, message: {}",
                    roomId, day, userId, request.getMessage());

            DefenseSubmitResponse response = judgeService.submitDefense(roomId, day, userId, request);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("❌ AI 변론 제출 처리 중 오류 - roomId: {}, day: {}", roomId, day, e);
            return ResponseEntity.ok(DefenseSubmitResponse.builder()
                    .roomId(roomId)
                    .day(day)
                    .submitted(false)
                    .build());
        }
    }

    /**
     * 헬퍼 메서드: 세션에서 사용자 ID 추출
     */
    private String getUserIdFromSession(SimpMessageHeaderAccessor headerAccessor) {
        // Principal에서 사용자 정보 추출
        if (headerAccessor.getUser() != null) {
            return headerAccessor.getUser().getName();
        }

        // SessionAttribute에서 추출 (fallback)
        java.util.Map<String, Object> sessionAttributes = headerAccessor.getSessionAttributes();
        if (sessionAttributes != null && sessionAttributes.containsKey("userId")) {
            return (String) sessionAttributes.get("userId");
        }

        log.warn("Could not extract userId from session");
        return "unknown_user";
    }

    /**
     * [임시 테스트용] PUB 신호를 강제로 발생시키는 API
     * GET /test/pub/{roomId}/{day}/{userId}
     */
    @GetMapping("/test/pub/{roomId}/{day}/{userId}")
    @ResponseBody
    public String testPubTrigger(@PathVariable String roomId,
                                 @PathVariable Integer day,
                                 @PathVariable String userId) {
        log.info("🚀 [TEST] PUB 로직 강제 실행 - roomId: {}, day: {}, userId: {}", roomId, day, userId);

        // 서비스의 PUB 처리 로직을 직접 호출 (5초 타이머 시작)
        judgeService.handleDefenseSuccess(roomId, day, userId);

        return "5초 타이머가 시작되었습니다! 5초 안에 POST를 보내거나 기다리세요.";
    }
}