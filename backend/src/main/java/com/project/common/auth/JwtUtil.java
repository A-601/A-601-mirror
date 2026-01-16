package com.project.common.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * JWT 토큰 검증 유틸리티 (WebSocket용)
 *
 * 역할:
 * - StompChannelInterceptor에서 JWT 토큰 검증
 * - 토큰에서 userId 추출
 * - JwtProvider를 래핑하여 검증 로직 분리
 *
 * 주의사항:
 * - JwtProvider.getSecretKey()가 필요 (로그인 구현 후 추가예정)
 * - 현재는 Mock 토큰으로 테스트
 *
 * 1. 현재: Mock 토큰으로 독립적으로 테스트
 * 2. 로그인 완료 후: JwtProvider와 연결
 * 3. 통합: 실제 JWT 토큰으로 E2E 테스트
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtUtil {

    private final JwtProvider jwtProvider;

    /**
     * JWT 토큰을 검증하고 Claims(토큰 정보)를 반환
     *
     * 플로우:
     * 1. Jwts.parser()로 JWT 파서 생성
     * 2. jwtProvider.getSecretKey()로 서명 검증
     * 3. 토큰 파싱 및 Claims 반환
     * 4. 예외 발생 시 IllegalArgumentException 던짐
     *
     * @param token JWT 토큰 (Bearer 제거 후 전달)
     * @return 토큰에서 추출한 Claims 객체 (subject, issuedAt, expiration 등)
     * @throws IllegalArgumentException 토큰이 유효하지 않으면 예외 발생
     *
     * 사용 예:
     * Claims claims = jwtUtil.validateToken(token);
     * String userId = claims.getSubject();
     */
    public Claims validateToken(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(jwtProvider.getSecretKey())  // 서명 검증
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (Exception e) {
            log.warn("JWT 검증 실패: {}", e.getMessage());
            throw new IllegalArgumentException("Invalid JWT Token", e);
        }
    }

    /**
     * 토큰에서 userId(subject) 추출
     *
     * @param token JWT 토큰
     * @return userId (Long으로 변환됨)
     *
     * 사용 예:
     * Long userId = jwtUtil.extractUserId(token);
     */
    public Long extractUserId(String token) {
        return Long.parseLong(validateToken(token).getSubject());
    }
}