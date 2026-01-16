package com.project.config;

import com.project.common.auth.JwtUtil;
import com.project.common.auth.StompPrincipal;
import com.project.repository.RedisAuthRepository;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.stereotype.Component;

/**
 * STOMP 채널 인터셉터
 *
 * 역할:
 * 1. CONNECT: JWT 토큰 검증 및 사용자 인증
 * 2. DISCONNECT: 연결 해제 처리
 *
 * 플로우:
 * 1. Authorization 헤더에서 JWT 토큰 추출
 * 2. 토큰 유효성 검증 (JwtUtil.validateToken)
 * 3. 토큰에서 userId 추출
 * 4. StompPrincipal에 userId 저장
 * 5. 이후 @MessageMapping에서 accessor.getUser().getName()으로 접근 가능
 *
 * 현재 상황:
 * - Mock 토큰으로 테스트 가능
 * - 로그인 팀이 JwtProvider 완료 후 실제 JWT로 전환
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class StompChannelInterceptor implements ChannelInterceptor {

    private final RedisAuthRepository redisAuthRepository;

    // 로그인 팀이 JwtProvider 완료 후 주입 (현재는 선택사항)
    private final JwtUtil jwtUtil;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        StompCommand command = accessor.getCommand();

        // command가 null인 경우 무시
        if (command == null) {
            return message;
        }

        // CONNECT: 최초 연결 시 JWT 검증
        if (StompCommand.CONNECT.equals(command)) {
            log.info("🔗 WebSocket CONNECT 요청");

            try {
                String authHeader = accessor.getFirstNativeHeader("Authorization");

                if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                    log.warn("❌ JWT 토큰 없음");
                    throw new IllegalArgumentException("JWT 토큰이 필요합니다.");
                }

                String token = authHeader.substring(7);

                // ========== 현재: Mock 토큰으로 테스트 ==========
                // mock-token-1, mock-token-2, ... mock-token-8 지원
                if (token.startsWith("mock-token-")) {
                    String userIdStr = token.replace("mock-token-", "");
                    accessor.setUser(new StompPrincipal(userIdStr));
                    // 세션 속성에도 저장 (MESSAGE 프레임에서 사용)
                    accessor.getSessionAttributes().put("userId", userIdStr);
                    log.info("✅ Mock 토큰으로 연결 - userId: {}, sessionId: {}", userIdStr, accessor.getSessionId());
                    return message;
                }

                // ========== 추후: 실제 JWT 검증 ==========
                try {
                    // 블랙리스트 확인
                    if (redisAuthRepository.isBlacklisted(token)) {
                        log.warn("❌ 로그아웃된 토큰");
                        throw new IllegalArgumentException("로그아웃된 토큰입니다.");
                    }

                    // JWT 검증 (JwtUtil 사용)
                    Claims claims = jwtUtil.validateToken(token);
                    String userId = claims.getSubject();

                    accessor.setUser(new StompPrincipal(userId));
                    // 세션 속성에도 저장 (MESSAGE 프레임에서 사용)
                    accessor.getSessionAttributes().put("userId", userId);
                    log.info("✅ JWT 토큰 검증 성공 - userId: {}, sessionId: {}", userId, accessor.getSessionId());

                } catch (IllegalArgumentException e) {
                    log.warn("❌ JWT 검증 실패: {}", e.getMessage());
                    throw e;
                }

            } catch (Exception e) {
                log.error("❌ CONNECT 처리 중 오류: {}", e.getMessage());
                throw new IllegalArgumentException("WebSocket 연결 인증 실패: " + e.getMessage());
            }
        }

        // SUBSCRIBE, MESSAGE 등: Principal이 없으면 세션에서 복원
        if (StompCommand.SUBSCRIBE.equals(command) || StompCommand.SEND.equals(command)) {
            if (accessor.getUser() == null) {
                // 세션 속성에서 userId 복원
                String userId = (String) accessor.getSessionAttributes().get("userId");
                if (userId != null) {
                    accessor.setUser(new StompPrincipal(userId));
                    log.debug("🔄 세션에서 Principal 복원 - userId: {}, command: {}", userId, command);
                } else {
                    log.error("❌ 세션에 userId 없음 - sessionId: {}", accessor.getSessionId());
                    throw new IllegalArgumentException("인증되지 않은 요청입니다. 먼저 CONNECT를 수행하세요.");
                }
            }
        }

        // DISCONNECT: 연결 해제
        if (StompCommand.DISCONNECT.equals(command)) {
            if (accessor.getUser() != null) {
                String userId = accessor.getUser().getName();
                log.info("👋 WebSocket DISCONNECT - userId: {}", userId);
            }
        }

        return message;
    }
}