package com.project.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.concurrent.TimeUnit;

@Repository
@RequiredArgsConstructor
public class RedisAuthRepository {

    private final RedisTemplate<String, Object> redisTemplate;

    // --- Refresh Token ---
    private String getRefreshKey(String userId) {
        return "auth:refresh:" + userId;
    }

    public void saveRefreshToken(String userId, String refreshToken, long durationMillis) {
        redisTemplate.opsForValue().set(getRefreshKey(userId), refreshToken, durationMillis, TimeUnit.MILLISECONDS);
    }

    public String getRefreshToken(String userId) {
        return (String) redisTemplate.opsForValue().get(getRefreshKey(userId));
    }

    public void deleteRefreshToken(String userId) {
        redisTemplate.delete(getRefreshKey(userId));
    }

    // --- Blacklist ---
    private String getBlacklistKey(String accessToken) {
        return "auth:blacklist:" + accessToken;
    }

    public void saveBlacklist(String accessToken, long durationMillis) {
        redisTemplate.opsForValue().set(getBlacklistKey(accessToken), "LOGOUT", durationMillis, TimeUnit.MILLISECONDS);
    }

    public boolean isBlacklisted(String accessToken) {
        return redisTemplate.hasKey(getBlacklistKey(accessToken));
    }

    // --- Email Verification ---
    // 1. 인증 코드 발송 (저장) + 쿨타임 설정
    public void sendVerificationCode(String email, String code, String purpose) {
        // 인증 코드 저장 (3분)
        String codeKey = "auth:email:code:" + purpose + ":" + email;
        redisTemplate.opsForValue().set(codeKey, code, 3, TimeUnit.MINUTES);

        // 쿨타임 설정 (1분) - 이 키가 있으면 발송 불가
        String cooldownKey = "auth:email:cooldown:" + purpose + ":" + email;
        redisTemplate.opsForValue().set(cooldownKey, "1", 1, TimeUnit.MINUTES);
    }

    // 2. 쿨타임 확인
    public boolean hasCooldown(String email, String purpose) {
        String cooldownKey = "auth:email:cooldown:" + purpose + ":" + email;
        return Boolean.TRUE.equals(redisTemplate.hasKey(cooldownKey));
    }

    // 3. 인증 코드 검증
    public boolean verificationCode(String email, String code, String purpose) {
        String codeKey = "auth:email:code:" + purpose + ":" + email;
        String storedCode = (String) redisTemplate.opsForValue().get(codeKey);

        if (storedCode != null && storedCode.equals(code)) {
            // 인증 성공 시: 코드 삭제 후 '인증됨' 상태 저장 (30분)
            redisTemplate.delete(codeKey);
            String verifiedKey = "auth:email:verified:" + purpose + ":" + email;
            redisTemplate.opsForValue().set(verifiedKey, "true", 30, TimeUnit.MINUTES);
            return true;
        }
        return false;
    }

    // 4. 인증 여부 확인
    public boolean isVerified(String email, String purpose) {
        String verifiedKey = "auth:email:verified:" + purpose + ":" + email;
        return Boolean.TRUE.equals(redisTemplate.hasKey(verifiedKey));
    }

    // 5. 인증 상태 삭제 (가입 완료 시)
    public void deleteVerifiedStatus(String email, String purpose) {
        String verifiedKey = "auth:email:verified:" + purpose + ":" + email;
        redisTemplate.delete(verifiedKey);
    }
}
