package com.project.repository;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.dto.ai.JudgeResponseDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.time.Duration;
import java.util.ArrayList;

import java.util.List;
import java.util.Set;

@Slf4j
@Repository
@RequiredArgsConstructor
public class RedisJudgeRepository {

    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;

    // Keys
    private static final String KEY_PLEA = "judge:plea:%s:%d:%d"; // roomId:day:userId
    private static final String KEY_PLEA_USERS = "judge:pleaUsers:%s:%d"; // roomId:day (Set for UserId List)
    private static final String KEY_LOCK = "judge:lock:%s:%d"; // roomId:day
    private static final String KEY_RESULT = "judge:result:%s:%d"; // roomId:day

    // TTL (All 2 hours except lock)
    private static final Duration TTL_PLEA = Duration.ofHours(2);
    private static final Duration TTL_LOCK = Duration.ofSeconds(120); // 120 secs
    private static final Duration TTL_RESULT = Duration.ofHours(2);

    /**
     * 변론 저장 (단일 유저)
     * AND 유저 목록 Set에 ID 추가 (조회용)
     * 
     * @return true if new plea saved (first time), false if already exists
     */
    public boolean savePlea(String roomId, Integer day, Integer userId, String message) {
        String pleaKey = String.format(KEY_PLEA, roomId, day, userId);
        String userSetKey = String.format(KEY_PLEA_USERS, roomId, day);

        // 1. Plea 저장 (SET NX) - 이미 제출했으면 무시
        Boolean isNew = redisTemplate.opsForValue().setIfAbsent(pleaKey, message, TTL_PLEA);

        // 2. 무조건 UserSet에 추가 (재시도 및 정합성 보장)
        redisTemplate.opsForSet().add(userSetKey, userId);
        redisTemplate.expire(userSetKey, TTL_PLEA);

        return Boolean.TRUE.equals(isNew);
    }

    /**
     * 해당 라운드의 모든 변론 조회
     */
    /**
     * 해당 라운드의 모든 변론 조회
     */
    public java.util.Map<Integer, String> getPleas(String roomId, Integer day) {
        String userSetKey = String.format(KEY_PLEA_USERS, roomId, day);

        // 1. 유저 ID 목록 조회
        Set<Object> userIdsObj = redisTemplate.opsForSet().members(userSetKey);
        if (userIdsObj == null || userIdsObj.isEmpty()) {
            return java.util.Collections.emptyMap();
        }

        List<Integer> userIds = userIdsObj.stream()
                .map(obj -> Integer.parseInt(obj.toString()))
                .sorted()
                .toList();

        // 2. MGET을 위한 Key 리스트 생성
        List<String> keys = new ArrayList<>();
        for (Integer uid : userIds) {
            keys.add(String.format(KEY_PLEA, roomId, day, uid));
        }

        // 3. 일괄 조회 (MGET)
        List<Object> messages = redisTemplate.opsForValue().multiGet(keys);

        java.util.Map<Integer, String> result = new java.util.HashMap<>();
        if (messages != null) {
            for (int i = 0; i < messages.size(); i++) {
                Object msgObj = messages.get(i);
                if (msgObj != null) {
                    result.put(userIds.get(i), msgObj.toString());
                }
            }
        }
        return result;
    }

    /**
     * 판결 생성 락 시도 (분산 락)
     * 
     * @return true if secured, false if already locked
     */
    public Boolean tryLock(String roomId, Integer day) {
        String lockKey = String.format(KEY_LOCK, roomId, day);
        // SET NX PX
        return redisTemplate.opsForValue().setIfAbsent(lockKey, "LOCKED", TTL_LOCK);
    }

    /**
     * 판결 결과 저장
     */
    public void saveResult(String roomId, Integer day, JudgeResponseDto result) {
        String resultKey = String.format(KEY_RESULT, roomId, day);
        redisTemplate.opsForValue().set(resultKey, result, TTL_RESULT);
    }

    /**
     * 판결 결과 조회 (캐시 확인용)
     */
    public JudgeResponseDto getResult(String roomId, Integer day) {
        String resultKey = String.format(KEY_RESULT, roomId, day);
        Object obj = redisTemplate.opsForValue().get(resultKey);

        if (obj instanceof JudgeResponseDto) {
            return (JudgeResponseDto) obj;
        } else if (obj != null) {
            return objectMapper.convertValue(obj, JudgeResponseDto.class);
        }
        return null;
    }

    /**
     * 현재 변론 제출자 수 반환
     */
    public Long getPleaCount(String roomId, Integer day) {
        String userSetKey = String.format(KEY_PLEA_USERS, roomId, day);
        return redisTemplate.opsForSet().size(userSetKey);
    }

    public void releaseLock(String roomId, Integer day) {
        String lockKey = String.format("judge:lock:%s:%d", roomId, day);
        redisTemplate.delete(lockKey);
        log.debug("🔓 [Redis] 락 해제 - key: {}", lockKey);
    }

    /**
     * 게임 종료 시 해당 방의 모든 판결 데이터 삭제
     */
    public void clearData(String roomId, int maxDay) {
        List<String> keysToDelete = new ArrayList<>();

        for (int day = 1; day <= maxDay; day++) {
            // 1. 해당 날짜의 제출자 목록 조회
            String userSetKey = String.format(KEY_PLEA_USERS, roomId, day);
            Set<Object> userIds = redisTemplate.opsForSet().members(userSetKey);

            if (userIds != null) {
                for (Object userIdObj : userIds) {
                    Integer userId = Integer.parseInt(userIdObj.toString());
                    keysToDelete.add(String.format(KEY_PLEA, roomId, day, userId));
                }
            }

            // 2. 집합 키, 락 키, 결과 키 삭제 목록 추가
            keysToDelete.add(userSetKey);
            keysToDelete.add(String.format(KEY_LOCK, roomId, day));
            keysToDelete.add(String.format(KEY_RESULT, roomId, day));
        }

        if (!keysToDelete.isEmpty()) {
            redisTemplate.delete(keysToDelete);
            log.info("🧹 [Redis] 게임 종료 데이터 정리 완료 - roomId: {}, keys: {}", roomId, keysToDelete.size());
        }
    }

}
