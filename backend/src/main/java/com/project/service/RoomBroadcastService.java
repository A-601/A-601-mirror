package com.project.service;

import com.project.domain.redis.RoomLog;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.dto.room.IsHostDto;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 방 메시지 브로드캐스트 서비스
 * 역할:
 * - 특정 방의 모든 클라이언트에게 메시지 전송
 * - RoomLog에 메시지 기록 (나중에 게임 로그 조회 시 활용)
 * - Spring의 SimpMessagingTemplate을 사용한 STOMP 메시지 발송
 * STOMP 토픽:
 * - /topic/room/{roomId}/... → 방의 모든 클라이언트가 수신
 * - /user/queue/... → 특정 사용자만 수신
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RoomBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;
    private final RedisRoomRepository redisRoomRepository;

    /**
     * 특정 방의 모든 클라이언트에게 메시지 브로드캐스트
     * 매커니즘:
     * - SimpMessagingTemplate.convertAndSend() 사용
     * - 모든 구독자가 메시지 수신
     *
     * @param roomId 목표 방 ID
     * @param destination 메시지 종류 (user-joined, chat, game-status 등)
     * @param payload 메시지 내용 (Object → JSON 자동 변환)
     */
    public void broadcastToRoom(String roomId, String destination, Object payload) {
        String topic = "/topic/room/" + roomId + "/" + destination;
        messagingTemplate.convertAndSend(topic, payload);
        log.debug("브로드캐스트 전송 - roomId: {}, destination: {}", roomId, destination);
    }

    /**
     * 사용자가 방에 입장했음을 다른 사용자들에게 알림
     *
     * @param roomId 입장한 방 ID
     * @param userId 입장한 사용자 ID
     */
    public void notifyUserJoined(String roomId, String userId) {
        Map<String, String> message = new HashMap<>();
        message.put("type", "USER_JOINED");
        message.put("userId", userId);
        message.put("timestamp", String.valueOf(System.currentTimeMillis()));

        saveRoomLog(roomId, "NOTICE", userId + "님이 참가했습니다.", userId, null);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);

        // 함께 현재 게임 상태(인원 포함) 브로드캐스트
        Map<String, Object> statusMsg = buildGameStatusMessage(roomId);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, statusMsg);

        log.info("사용자 입장 알림 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 사용자가 방에서 나갔음을 다른 사용자들에게 알림
     *
     * @param roomId 나간 방 ID
     * @param userId 나간 사용자 ID
     */
    public void notifyUserLeft(String roomId, String userId) {
        Map<String, String> message = new HashMap<>();
        message.put("type", "USER_LEFT");
        message.put("userId", userId);
        message.put("timestamp", String.valueOf(System.currentTimeMillis()));

        saveRoomLog(roomId, "NOTICE", userId + "님이 나갔습니다.", userId, null);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);

        // 함께 현재 게임 상태(인원 포함) 브로드캐스트
        Map<String, Object> statusMsg = buildGameStatusMessage(roomId);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, statusMsg);

        // 남아있는 모든 플레이어에게 방장 여부 업데이트 (방장이 나갔을 수 있음)
        broadcastHostStatusToAllPlayers(roomId);

        log.info("사용자 퇴장 알림 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 게임 상태 변경 알림
     *
     * @param roomId 방 ID
     * @param status 새로운 게임 상태 (WAITING, INGAME, FINISHED 등)
     */
    public void updateGameStatus(String roomId, String status) {
        Map<String, Object> message = buildGameStatusMessage(roomId);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, message);
        log.info("게임 상태 변경 - roomId: {}, status: {}", roomId, status);
    }

    /**
     * GAME_STATUS 메시지 구성 (새 형식)
     */
    public Map<String, Object> buildGameStatusMessage(String roomId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        
        // userList 구성
        List<Map<String, Object>> userList = new ArrayList<>();
        if (allPlayers != null) {
            for (RoomPlayer player : allPlayers.values()) {
                Map<String, Object> userInfo = new HashMap<>();
                userInfo.put("userId", player.getUserId());
                userInfo.put("nickName", player.getNickname());
                userInfo.put("isReady", null);  // 차후 구현
                userInfo.put("status", null);   // 차후 구현
                userList.add(userInfo);
            }
        }
        
        // data 객체 구성
        Map<String, Object> data = new HashMap<>();
        data.put("hostId", roomInfo != null ? roomInfo.getHostId() : null);
        data.put("title", roomInfo != null ? roomInfo.getTitle() : null);
        data.put("currentUsers", allPlayers != null ? allPlayers.size() : 0);
        data.put("maxUsers", roomInfo != null ? roomInfo.getMaxUsers() : 0);
        data.put("status", roomInfo != null ? roomInfo.getStatus().name() : "UNKNOWN");
        data.put("userList", userList);
        
        // 최상위 메시지 객체
        Map<String, Object> message = new HashMap<>();
        message.put("type", "GAME_STATUS");
        message.put("data", data);
        
        return message;
    }

    /**
     * 소켓 연결 시 현재 방 상태 전송 (게임 상태)
     *
     * @param roomId 방 ID
     */
    public void broadcastGameStatusOnConnect(String roomId) {
        Map<String, Object> statusMsg = buildGameStatusMessage(roomId);
        messagingTemplate.convertAndSend("/topic/room/" + roomId, statusMsg);
        log.info("소켓 연결 시 게임 상태 브로드캐스트 - roomId: {}", roomId);
    }

    /**
     * 채팅 메시지 브로드캐스트
     *
     * @param roomId 방 ID
     * @param userId 메시지 전송자 ID
     * @param content 메시지 내용
     */
    public void broadcastChatMessage(String roomId, String userId, String content) {
        Map<String, String> message = new HashMap<>();
        message.put("userId", userId);
        message.put("content", content);
        message.put("timestamp", String.valueOf(System.currentTimeMillis()));

        saveRoomLog(roomId, "CHAT", content, userId, null);
        broadcastToRoom(roomId, "chat", message);
        log.info("채팅 메시지 브로드캐스트 - roomId: {}, userId: {}", roomId, userId);
    }

    /**
     * 방장 변경 알림
     *
     * @param roomId 방 ID
     * @param newHostId 새로운 방장 ID
     */
    public void notifyHostChanged(String roomId, String newHostId) {
        Map<String, String> message = new HashMap<>();
        message.put("event", "HOST_CHANGED");
        message.put("newHostId", newHostId);
        message.put("timestamp", String.valueOf(System.currentTimeMillis()));

        saveRoomLog(roomId, "NOTICE", newHostId + "님이 새로운 방장이 되었습니다.", newHostId, null);
        broadcastToRoom(roomId, "host-changed", message);
        log.info("👑 방장 변경 알림 - roomId: {}, newHostId: {}", roomId, newHostId);
    }

    /**
     * 방의 모든 플레이어에게 방장 여부 업데이트 전송
     * 사용자 퇴장 후 호출되어 남아있는 플레이어들의 방장 상태를 갱신
     *
     * @param roomId 방 ID
     */
    public void broadcastHostStatusToAllPlayers(String roomId) {
        try {
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
            
            if (roomInfo == null || allPlayers == null || allPlayers.isEmpty()) {
                return;
            }
            
            // 각 플레이어별로 개인 토픽에 IS_HOST 메시지 전송
            for (RoomPlayer player : allPlayers.values()) {
                boolean isHost = roomInfo.getHostId().equals(player.getUserId());
                
                // accessToken 검증
                String accessToken = player.getAccessToken();
                if (accessToken == null || accessToken.isEmpty()) {
                    log.warn("⚠️ accessToken 없음 - userId: {}, roomId: {} - IS_HOST 전송 불가", 
                             player.getUserId(), roomId);
                    continue;
                }
                
                IsHostDto hostDto = IsHostDto.builder()
                    .type("IS_HOST")
                    .isHost(isHost)
                    .build();
                
                // 개인 토픽으로 전송
                messagingTemplate.convertAndSend(
                    "/topic/room/" + roomId + "/" + accessToken, 
                    hostDto
                );
                
                log.info("✅ IS_HOST 업데이트 전송 - roomId: {}, userId: {}, isHost: {}, destination: /topic/room/{}/{}", 
                         roomId, player.getUserId(), isHost, roomId, accessToken);
            }
        } catch (Exception e) {
            log.warn("방장 상태 브로드캐스트 실패 - roomId: {}", roomId, e);
        }
    }

    /**
     * RoomLog에 로그 저장
     *
     * @param roomId 방 ID
     * @param type 로그 타입 (NOTICE, CHAT, KILL, HEAL, VOTE 등)
     * @param msg 로그 메시지
     * @param userId 행동 주체
     * @param targetUserId 대상 (선택사항)
     */
    private void saveRoomLog(String roomId, String type, String msg, String userId, String targetUserId) {
        RoomLog roomLog = RoomLog.builder()
                .type(type)
                .msg(msg)
                .userId(userId)
                .targetUserId(targetUserId)
                .time(String.valueOf(System.currentTimeMillis()))
                .build();

        redisRoomRepository.addLog(roomId, roomLog);
        log.info("📝 RoomLog 저장 - roomId: {}, type: {}, msg: {}, userId: {}", roomId, type, msg, userId);
    }
}