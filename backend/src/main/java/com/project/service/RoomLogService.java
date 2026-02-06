package com.project.service;

import com.project.domain.redis.RoomLog;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class RoomLogService {

    private final RedisRoomRepository redisRoomRepository;

    public void saveRoomLog(String roomId, String type, String msg, String userId) {
        RoomLog roomLog = RoomLog.builder()
                .type(type)
                .msg(msg)
                .userId(userId)
                .targetUserId(null)
                .time(String.valueOf(System.currentTimeMillis()))
                .build();

        redisRoomRepository.addLog(roomId, roomLog);
        log.info("📝 RoomLog 저장 - roomId: {}, type: {}, msg: {}, userId: {}", roomId, type, msg, userId);
    }
}
