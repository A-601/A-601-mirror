package com.project.common.websocket;

import com.project.common.auth.CustomUserDetails;
import com.project.common.auth.JwtProvider;
import com.project.service.CustomUserDetailsService;
import com.project.service.RoomService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.context.annotation.Lazy;

import java.util.Map;

@Slf4j
@Configuration
public class StompHandler implements ChannelInterceptor {

    private final JwtProvider jwtProvider;
    private final RoomService roomService;
    private final CustomUserDetailsService userDetailsService;

    public StompHandler(JwtProvider jwtProvider, @Lazy RoomService roomService, CustomUserDetailsService userDetailsService) {
        this.jwtProvider = jwtProvider;
        this.roomService = roomService;
        this.userDetailsService = userDetailsService;
    }

    // 1. 메시지 발송 전(CONNECT, SUBSCRIBE 등) 인터셉트
    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);

        // 1-1. 연결(CONNECT) 시 JWT 인증
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String jwt = accessor.getFirstNativeHeader("Authorization");
            if (jwt == null || !jwt.startsWith("Bearer ")) {
                throw new IllegalArgumentException("JWT Token is missing or invalid in Connection Header");
            }

            jwt = jwt.substring(7);
            if (jwtProvider.validateToken(jwt)) {
                // 토큰에서 PK(Long) 추출 후 DB 조회하여 LoginId(String) 획득
                Long userIdPk = jwtProvider.getUserId(jwt);
                CustomUserDetails userDetails = (CustomUserDetails) userDetailsService.loadUserById(userIdPk);
                String loginId = String.valueOf(userDetails.getUser().getId());
                
                // 간이 인증 객체 생성 (Principal 설정)
                UsernamePasswordAuthenticationToken auth = 
                    new UsernamePasswordAuthenticationToken(loginId, null, userDetails.getAuthorities());
                accessor.setUser(auth);
                
                // 세션 속성에도 userId 저장 (Principal 유실 대비)
                Map<String, Object> sessionAttributes = accessor.getSessionAttributes();
                if (sessionAttributes != null) {
                    sessionAttributes.put("userId", loginId);
                }
                log.info("WebSocket Connected: userId={}", loginId);
            } else {
                // 토큰 검증 실패 시 연결 거부
                throw new IllegalArgumentException("Invalid or Expired JWT Token");
            }
        }
        
        // 1-2. 구독(SUBSCRIBE) 시 Room ID 세션 저장 + Redis 상태 업데이트
        else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            String destination = accessor.getDestination(); // e.g. /topic/room/{roomId}
            if (destination != null && destination.startsWith("/topic/room/")) {
                String remaining = destination.substring("/topic/room/".length());
                String roomId = remaining.contains("/") ? remaining.split("/")[0] : remaining;
                
                String sessionId = accessor.getSessionId();
                
                // Principal 또는 SessionAttribute에서 userId 획득
                String userId = (accessor.getUser() != null) ? accessor.getUser().getName() : null;
                if (userId == null) {
                    Map<String, Object> sessionAttributes = accessor.getSessionAttributes();
                    if (sessionAttributes != null) {
                        userId = (String) sessionAttributes.get("userId");
                    }
                }

                // 세션 속성에 roomId 저장 (Disconnect 시 사용)
                Map<String, Object> sessionAttributes = accessor.getSessionAttributes();
                if (sessionAttributes != null) {
                    sessionAttributes.put("roomId", roomId);
                }

                // Redis에 Socket Session ID 업데이트
                if (userId != null) {
                    try {
                        log.info("Processing SUBSCRIBE for User: {}, Room: {}, Session: {}", userId, roomId, sessionId);
                         roomService.syncPlayerSession(roomId, userId, sessionId);
                    } catch (Exception e) {
                        log.error("Failed to sync player session for user {} in room {}", userId, roomId, e);
                    }
                } else {
                    log.warn("SUBSCRIBE failed to identify User or Room. UserId: {}, RoomId: {}", userId, roomId);
                }
            }
        }

        return message;
    }

    // 2. 연결 종료(Disconnect) 이벤트 리스너 -> 실제 브라우저 종료/네트워크 단절 감지
    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        
        log.info("WebSocket Disconnected - Session ID: {}", sessionId);

        try {
            // Redis에 저장된 세션 정보를 기반으로 퇴장 처리
            roomService.cleanUpDisconnectedSession(sessionId);
        } catch (Exception e) {
            log.error("Error during auto-leave processing", e);
        }
    }
}
