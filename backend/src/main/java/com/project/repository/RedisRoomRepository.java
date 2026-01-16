package com.project.repository;

import com.project.domain.redis.RoomAction;
import com.project.domain.redis.RoomDefense;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomLog;
import com.project.domain.redis.RoomPlayer;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class RedisRoomRepository {

    private final RedisTemplate<String, Object> redisTemplate;

    // Key Generators
    private String getKeyRoomInfo(String roomId) { return "room:" + roomId + ":info"; }
    private String getKeyRoomPlayers(String roomId) { return "room:" + roomId + ":players"; }
    private String getKeyRoomActions(String roomId, int turn) { return "room:" + roomId + ":actions:" + turn; }
    private String getKeyRoomDefense(String roomId, int turn) { return "room:" + roomId + ":defense:" + turn; }
    private String getKeyRoomLogs(String roomId) { return "room:" + roomId + ":logs"; }

    // --- Room Info (Value) ---
    public void saveRoomInfo(String roomId, RoomInfo info) {
        redisTemplate.opsForValue().set(getKeyRoomInfo(roomId), info);
        redisTemplate.expire(getKeyRoomInfo(roomId), 24, TimeUnit.HOURS);
    }

    public RoomInfo getRoomInfo(String roomId) {
        return (RoomInfo) redisTemplate.opsForValue().get(getKeyRoomInfo(roomId));
    }

    // --- Room Players (Hash: UserId -> PlayerDTO) ---
    public void addPlayer(String roomId, RoomPlayer player) {
        redisTemplate.opsForHash().put(getKeyRoomPlayers(roomId), player.getUserId(), player);
    }

    public RoomPlayer getPlayer(String roomId, String userId) {
        return (RoomPlayer) redisTemplate.opsForHash().get(getKeyRoomPlayers(roomId), userId);
    }

    public Map<String, RoomPlayer> getAllPlayers(String roomId) {
        Map<Object, Object> entries = redisTemplate.opsForHash().entries(getKeyRoomPlayers(roomId));
        return entries.entrySet().stream()
                .collect(Collectors.toMap(
                        e -> (String) e.getKey(),
                        e -> (RoomPlayer) e.getValue()
                ));
    }

    public void removePlayer(String roomId, String userId) {
        redisTemplate.opsForHash().delete(getKeyRoomPlayers(roomId), userId);
    }

    // --- Game Actions (Hash: UserId -> RoomAction) ---
    public void saveAction(String roomId, int turn, RoomAction action) {
        redisTemplate.opsForHash().put(getKeyRoomActions(roomId, turn), action.getUserId(), action);
    }
    
    public Map<String, RoomAction> getActions(String roomId, int turn) {
        Map<Object, Object> entries = redisTemplate.opsForHash().entries(getKeyRoomActions(roomId, turn));
        return entries.entrySet().stream()
                .collect(Collectors.toMap(
                        e -> (String) e.getKey(),
                        e -> (RoomAction) e.getValue()
                ));
    }

    // --- Game Defense (Hash: UserId -> RoomDefense) ---
    public void saveDefense(String roomId, int turn, RoomDefense defense) {
        redisTemplate.opsForHash().put(getKeyRoomDefense(roomId, turn), defense.getUserId(), defense);
    }

    public Map<String, RoomDefense> getDefenses(String roomId, int turn) {
        Map<Object, Object> entries = redisTemplate.opsForHash().entries(getKeyRoomDefense(roomId, turn));
        return entries.entrySet().stream()
                .collect(Collectors.toMap(
                        e -> (String) e.getKey(),
                        e -> (RoomDefense) e.getValue()
                ));
    }

    // --- Game Logs (List: RoomLog) ---
    public void addLog(String roomId, RoomLog log) {
        redisTemplate.opsForList().rightPush(getKeyRoomLogs(roomId), log);
        redisTemplate.expire(getKeyRoomLogs(roomId), 24, TimeUnit.HOURS);
    }

    public List<RoomLog> getLogs(String roomId) {
        List<Object> rawList = redisTemplate.opsForList().range(getKeyRoomLogs(roomId), 0, -1);
        if (rawList == null) return List.of();
        return rawList.stream()
                .map(obj -> (RoomLog) obj)
                .collect(Collectors.toList());
    }
}
