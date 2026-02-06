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

import com.project.domain.redis.SocketSessionInfo;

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
    private String getKeyRoomList() { return "room:list"; }
    private String getKeyRoomTitles() { return "room:titles"; }

    // --- Room Info (Value) ---
    public void saveRoomInfo(String roomId, RoomInfo info) {
        redisTemplate.opsForValue().set(getKeyRoomInfo(roomId), info);
        redisTemplate.expire(getKeyRoomInfo(roomId), 24, TimeUnit.HOURS);
        redisTemplate.opsForSet().add(getKeyRoomList(), roomId);
    }

    public void deleteRoomInfo(String roomId) {
        redisTemplate.delete(getKeyRoomInfo(roomId));
        redisTemplate.opsForSet().remove(getKeyRoomList(), roomId);
        redisTemplate.delete(getKeyRoomLogs(roomId));
    }

    public RoomInfo getRoomInfo(String roomId) {
        return (RoomInfo) redisTemplate.opsForValue().get(getKeyRoomInfo(roomId));
    }

    public void updateRoomInfo(String roomId, RoomInfo info) {
        // saveRoomInfo와 동일하지만 명확성을 위해 별도 메서드로 제공
        saveRoomInfo(roomId, info);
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

    public java.util.Set<String> getAllRoomIds() {
        java.util.Set<Object> members = redisTemplate.opsForSet().members(getKeyRoomList());
        if (members == null) return java.util.Collections.emptySet();
        return members.stream().map(Object::toString).collect(Collectors.toSet());
    }

    public boolean isTitleExists(String title) {
        return Boolean.TRUE.equals(redisTemplate.opsForSet().isMember(getKeyRoomTitles(), title));
    }

    public void addTitle(String title) {
        redisTemplate.opsForSet().add(getKeyRoomTitles(), title);
    }

    public void removeTitle(String title) {
        redisTemplate.opsForSet().remove(getKeyRoomTitles(), title);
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

    public void deleteActions(String roomId) {
        String pattern = "room:" + roomId + ":actions:*";
        java.util.Set<String> keys = redisTemplate.keys(pattern);
        if (keys != null && !keys.isEmpty()) {
            redisTemplate.delete(keys);
        }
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

    public void saveSocketSession(String sessionId, String roomId, String userId) {
        SocketSessionInfo info = new SocketSessionInfo(roomId, userId);
        redisTemplate.opsForValue().set("socket:" + sessionId, info);
        redisTemplate.expire("socket:" + sessionId, 24, TimeUnit.HOURS);
    }

    public SocketSessionInfo getSocketSession(String sessionId) {
        try {
            Object obj = redisTemplate.opsForValue().get("socket:" + sessionId);
            if (obj instanceof SocketSessionInfo) {
                return (SocketSessionInfo) obj;
            }
        } catch (Exception e) {
            // Deserialization failed (likely old/incompatible data format)
            // Clean up to prevent persistent errors
            redisTemplate.delete("socket:" + sessionId);
        }
        return null;
    }

    public void deleteSocketSession(String sessionId) {
        redisTemplate.delete("socket:" + sessionId);
    }

    public void removeSocketSession(String sessionId) {
        deleteSocketSession(sessionId);
    }
}
