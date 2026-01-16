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
    private String getEmailKey(String email) {
        return "auth:email:" + email;
    }

    public void saveEmailCode(String email, String code, long durationSeconds) {
        redisTemplate.opsForValue().set(getEmailKey(email), code, durationSeconds, TimeUnit.SECONDS);
    }

    public String getEmailCode(String email) {
        return (String) redisTemplate.opsForValue().get(getEmailKey(email));
    }
}
