package com.project.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.concurrent.TimeUnit;

@Repository
@RequiredArgsConstructor
public class RedisAuthRepository {

    private final RedisTemplate<String, Object> redisTemplate;
    private final org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;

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

    // --- Password Reset ---
    // Prefix: doubt:pwreset:
    // IMPORTANT: Use stringRedisTemplate for INCR operations to avoid JSON
    // serialization issues

    // 1. OTP 저장 (발송 시점)
    public void savePasswordResetOtp(String loginId, String email, String otpHash, long ttlSeconds) {
        String otpKey = "doubt:pwreset:otp:" + loginId + ":" + email;
        String tryKey = "doubt:pwreset:otp_try:" + loginId + ":" + email;

        // OTP 저장 (Hash)
        stringRedisTemplate.opsForValue().set(otpKey, otpHash, ttlSeconds, TimeUnit.SECONDS);
        // Try Count 0으로 초기화/덮어쓰기
        stringRedisTemplate.opsForValue().set(tryKey, "0", ttlSeconds, TimeUnit.SECONDS);
    }

    public String getPasswordResetOtpHash(String loginId, String email) {
        String otpKey = "doubt:pwreset:otp:" + loginId + ":" + email;
        return stringRedisTemplate.opsForValue().get(otpKey);
    }

    public void deletePasswordResetOtp(String loginId, String email) {
        String otpKey = "doubt:pwreset:otp:" + loginId + ":" + email;
        stringRedisTemplate.delete(otpKey);
    }

    // 2. Try Count (검증 시점)
    public Long increasePasswordResetTryCount(String loginId, String email) {
        String tryKey = "doubt:pwreset:otp_try:" + loginId + ":" + email;
        return stringRedisTemplate.opsForValue().increment(tryKey);
    }

    public void deletePasswordResetTryCount(String loginId, String email) {
        String tryKey = "doubt:pwreset:otp_try:" + loginId + ":" + email;
        stringRedisTemplate.delete(tryKey);
    }

    // 3. Cooldown (발송 쿨타임)
    public void activatePasswordResetCooldown(String loginId, String email, long ttlSeconds) {
        String cooldownKey = "doubt:pwreset:cooldown:" + loginId + ":" + email;
        stringRedisTemplate.opsForValue().set(cooldownKey, "1", ttlSeconds, TimeUnit.SECONDS);
    }

    public boolean isPasswordResetCooldownActive(String loginId, String email) {
        String cooldownKey = "doubt:pwreset:cooldown:" + loginId + ":" + email;
        return Boolean.TRUE.equals(stringRedisTemplate.hasKey(cooldownKey));
    }

    // 4. Reset Token (재설정 토큰)
    // 1회용, 10분 유효
    public void savePasswordResetToken(String resetToken, Long userId, long ttlSeconds) {
        String tokenKey = "doubt:pwreset:token:" + resetToken;
        stringRedisTemplate.opsForValue().set(tokenKey, String.valueOf(userId), ttlSeconds, TimeUnit.SECONDS);
    }

    public Long getUserIdByPasswordResetToken(String resetToken) {
        String tokenKey = "doubt:pwreset:token:" + resetToken;
        String userIdStr = stringRedisTemplate.opsForValue().get(tokenKey);
        if (userIdStr == null) {
            return null;
        }
        return Long.parseLong(userIdStr);
    }

    public void deletePasswordResetToken(String resetToken) {
        String tokenKey = "doubt:pwreset:token:" + resetToken;
        stringRedisTemplate.delete(tokenKey);
    }
}
