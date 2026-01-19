package com.project.config;

import com.project.config.StompChannelInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocket STOMP 설정
 *
 * 역할:
 * - WebSocket 엔드포인트 등록 (/ws-stomp)
 * - 메시지 브로커 설정 (SimpleBroker 사용)
 * - 애플리케이션 destination prefix 설정 (/app)
 * - STOMP 인터셉터 등록 (JWT 검증)
 */
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final StompChannelInterceptor stompChannelInterceptor;

    /**
     * 메시지 브로커 설정
     *
     * - /topic: 브로드캐스트 (모든 구독자가 수신)
     * - /queue: 개별 메시지 (특정 사용자만 수신)
     */
    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    /**
     * WebSocket 엔드포인트 등록
     *
     * ws://localhost:8080/ws-stomp
     *
     * - setAllowedOrigins("*"): CORS 허용 (필요시 특정 도메인으로 제한)
     * - 순수 WebSocket만 사용 (SockJS 폴백 제거)
     */
    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws-stomp")
                .setAllowedOrigins("*");
    }

    /**
     * 클라이언트 인바운드 채널 설정
     *
     * StompChannelInterceptor:
     * - CONNECT 시 JWT 토큰 검증
     * - 토큰에서 userId 추출
     * - DISCONNECT 시 로그 기록
     */
    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(stompChannelInterceptor);
    }
}