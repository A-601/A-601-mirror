package com.project.common.auth;

import java.security.Principal;

/**
 * WebSocket STOMP 연결에서 사용자 정보를 저장하는 Principal 구현체
 *
 * 용도:
 * - JWT 토큰에서 추출한 userId를 WebSocket 세션에 저장
 * - StompChannelInterceptor에서 accessor.setUser()로 설정됨
 * - @MessageMapping 메서드에서 SimpMessageHeaderAccessor.getUser()로 접근 가능
 */
public class StompPrincipal implements Principal {

    private String userId;

    public StompPrincipal(String userId) {
        this.userId = userId;
    }

    /**
     * Principal 인터페이스 구현
     * WebSocket에서 principal.getName()으로 userId 조회
     */
    @Override
    public String getName() {
        return userId;
    }

    /**
     * userId를 직접 접근할 때 사용
     */
    public String getUserId() {
        return userId;
    }
}