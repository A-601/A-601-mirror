package com.project.repository;

import com.project.domain.redis.RoomAction;
import com.project.domain.redis.RoomDefense;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomLog;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.Set;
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
    private String getKeyUserRoom(String userId) { return "user:" + userId + ":room"; }  // userId → roomId 매핑 (deprecated)
    private String getKeySocketSession(String sessionId) { return "socket:session:" + sessionId; }  // sessionId → SocketSessionInfo 매핑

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



    // ============================================================
    // WebSocket 연결 관리용 메서드
    // ============================================================

    /**
     * 방의 플레이어 수 조회
     *
     * @param roomId 방 ID
     * @return 현재 방에 있는 플레이어 수
     */
    public int getRoomPlayerCount(String roomId) {
        Long count = redisTemplate.opsForHash().size(getKeyRoomPlayers(roomId));
        return count != null ? count.intValue() : 0;
    }

    /**
     * 플레이어를 방에 추가
     * (기존의 addPlayer()와 동일)
     *
     * @param roomId 방 ID
     * @param player 추가할 플레이어
     */
    public void addPlayerToRoom(String roomId, RoomPlayer player) {
        redisTemplate.opsForHash().put(getKeyRoomPlayers(roomId), player.getUserId(), player);
    }

    /**
     * 방에서 플레이어 제거
     * (기존의 removePlayer()와 동일)
     *
     * @param roomId 방 ID
     * @param userId 제거할 사용자 ID
     */
    public void removePlayerFromRoom(String roomId, String userId) {
        redisTemplate.opsForHash().delete(getKeyRoomPlayers(roomId), userId);
    }

    /**
     * 방에서 특정 플레이어 조회
     * (getPlayer()를 Optional로 래핑)
     *
     * @param roomId 방 ID
     * @param userId 조회할 사용자 ID
     * @return Optional로 감싼 RoomPlayer
     */
    public java.util.Optional<RoomPlayer> findPlayerInRoom(String roomId, String userId) {
        RoomPlayer player = (RoomPlayer) redisTemplate.opsForHash().get(getKeyRoomPlayers(roomId), userId);
        return java.util.Optional.ofNullable(player);
    }

    /**
     * 방에서 플레이어 정보 업데이트
     * (addPlayerToRoom()과 동일 - 덮어쓰기)
     *
     * @param roomId 방 ID
     * @param player 업데이트할 플레이어 정보
     */
    public void updatePlayerInRoom(String roomId, RoomPlayer player) {
        redisTemplate.opsForHash().put(getKeyRoomPlayers(roomId), player.getUserId(), player);
    }

    /**
     * 방에 대한 RoomLog 저장
     * (기존의 addLog()와 동일)
     *
     * @param roomId 방 ID
     * @param log 저장할 로그
     */
    public void saveRoomLog(String roomId, RoomLog log) {
        redisTemplate.opsForList().rightPush(getKeyRoomLogs(roomId), log);
        redisTemplate.expire(getKeyRoomLogs(roomId), 24, TimeUnit.HOURS);
    }

    /**
     * 방 정보 조회
     * (getRoomInfo()를 Optional로 래핑)
     *
     * @param roomId 방 ID
     * @return Optional로 감싼 RoomInfo
     */
    public java.util.Optional<RoomInfo> findRoom(String roomId) {
        RoomInfo roomInfo = (RoomInfo) redisTemplate.opsForValue().get(getKeyRoomInfo(roomId));
        return java.util.Optional.ofNullable(roomInfo);
    }

    /**
     * 모든 방을 순회하여 특정 userId를 찾기
     * (RULE 1 구현용)
     *
     * @param userId 찾을 사용자 ID
     * @return 사용자가 연결된 방 ID (Optional)
     */
    public java.util.Optional<String> findRoomByUserId(String userId) {
        // Redis의 모든 room:*:players에서 userId 찾기
        Set<String> keys = redisTemplate.keys("room:*:players");
        if (keys != null) {
            for (String key : keys) {
                Boolean exists = redisTemplate.opsForHash().hasKey(key, userId);
                if (Boolean.TRUE.equals(exists)) {
                    // key에서 roomId 추출
                    // key 형식: "room:123:players" → "123"
                    String roomId = key.substring(5, key.lastIndexOf(":players"));
                    return java.util.Optional.of(roomId);
                }
            }
        }
        return java.util.Optional.empty();
    }

    /**
     * userId → roomId 매핑 저장 (방 입장 시)
     * DISCONNECT 이벤트에서 userId만으로 roomId를 찾기 위해 사용
     *
     * @param userId 사용자 ID
     * @param roomId 방 ID
     */
    public void setUserRoom(String userId, String roomId) {
        redisTemplate.opsForValue().set(getKeyUserRoom(userId), roomId);
        redisTemplate.expire(getKeyUserRoom(userId), 24, TimeUnit.HOURS);
    }

    /**
     * userId에 해당하는 roomId 조회
     * DISCONNECT 이벤트에서 사용
     *
     * @param userId 사용자 ID
     * @return 사용자가 속한 roomId (Optional)
     */
    public java.util.Optional<String> getUserRoom(String userId) {
        String roomId = (String) redisTemplate.opsForValue().get(getKeyUserRoom(userId));
        return java.util.Optional.ofNullable(roomId);
    }

    /**
     * userId → roomId 매핑 삭제 (방 나가기 시)
     *
     * @param userId 사용자 ID
     */
    public void deleteUserRoom(String userId) {
        redisTemplate.delete(getKeyUserRoom(userId));
    }


    // ============================================================
    // Session 기반 관리 (SocketSessionInfo 사용)
    // ============================================================

    /**
     * 세션 정보 저장 (sessionId → SocketSessionInfo)
     *
     * @param sessionId WebSocket 세션 ID
     * @param sessionInfo 세션 정보 (roomId, userId)
     */
    public void saveSocketSession(String sessionId, SocketSessionInfo sessionInfo) {
        redisTemplate.opsForValue().set(getKeySocketSession(sessionId), sessionInfo);
        redisTemplate.expire(getKeySocketSession(sessionId), 24, TimeUnit.HOURS);
    }

    /**
     * 세션 정보 조회
     *
     * @param sessionId WebSocket 세션 ID
     * @return SocketSessionInfo (roomId, userId)
     */
    public java.util.Optional<SocketSessionInfo> getSocketSession(String sessionId) {
        SocketSessionInfo sessionInfo = (SocketSessionInfo) redisTemplate.opsForValue().get(getKeySocketSession(sessionId));
        return java.util.Optional.ofNullable(sessionInfo);
    }

    /**
     * 세션 정보 삭제 (DISCONNECT 시)
     *
     * @param sessionId WebSocket 세션 ID
     */
    public void deleteSocketSession(String sessionId) {
        redisTemplate.delete(getKeySocketSession(sessionId));
    }

    /**
     * 세션 정보 업데이트 (방 이동 시)
     *
     * @param sessionId WebSocket 세션 ID
     * @param roomId 새로운 방 ID
     */
    public void updateSocketSessionRoom(String sessionId, String roomId) {
        java.util.Optional<SocketSessionInfo> sessionOpt = getSocketSession(sessionId);
        if (sessionOpt.isPresent()) {
            SocketSessionInfo sessionInfo = sessionOpt.get();
            sessionInfo.setRoomId(roomId);
            saveSocketSession(sessionId, sessionInfo);
        }
    }

}
