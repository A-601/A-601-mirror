package com.project.controller;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.RoomAction;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.RoomPhases;
import com.project.dto.ChatMessageDto;
import com.project.dto.RoomConnectResponse;
import com.project.dto.room.RoomJoinRequest;
import com.project.repository.RedisRoomRepository;
import com.project.service.GamePhaseService;
import com.project.service.RoomConnectionService;
import com.project.service.RoomService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketController {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final GamePhaseService gamePhaseService;
    private final RoomConnectionService roomConnectionService;
    private final RoomService roomService;

    /**
     * 방 연결 요청 (roomId를 요청 본문에서 받는 버전)
     * /app/room/connect -> /topic/connect-response/{userId}
     * test-websocket.html에서 사용하는 방식
     */
    @MessageMapping("/room/connect")
    public void connectRoom(@Payload RoomJoinRequest request,
                            SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String sessionId = headerAccessor.getSessionId();
            String accessToken = getAccessTokenFromHeader(headerAccessor);
            String roomId = request != null ? request.getRoomId() : null;

            log.info("🔗 /app/room/connect 수신 - userId: {}, sessionId: {}, roomId: {}", userId, sessionId, roomId);

            if (userId == null || "unknown_user".equals(userId)) {
                log.warn("❌ User authentication failed - userId: {}", userId);
                sendConnectResponse(userId != null ? userId : "unknown", false, "User authentication failed");
                return;
            }

            if (roomId == null || roomId.isEmpty()) {
                log.warn("❌ RoomId is null or empty");
                sendConnectResponse(userId, false, "RoomId is required");
                return;
            }

            // 통합 로직 호출
            RoomConnectResponse response = roomConnectionService.connectToRoom(userId, sessionId, roomId, request);

            log.info("✅ 방 연결 응답 전송 - userId: {}, success: {}, destination: /topic/connect-response/{}", 
                     userId, response.isSuccess(), userId);

            // 결과 전송
            messagingTemplate.convertAndSend("/topic/connect-response/" + userId, response);

            // 개인 토픽 라우팅용 토큰 저장 (있을 경우)
            try {
                RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
                if (player != null && accessToken != null && !accessToken.isEmpty()) {
                    player.setAccessToken(accessToken);
                    redisRoomRepository.addPlayer(roomId, player);
                }
            } catch (Exception ex) {
                log.warn("Failed to persist accessToken for userId: {} in roomId: {}", userId, roomId, ex);
            }

        } catch (Exception e) {
            log.error("❌ Error connecting to room", e);
            sendConnectResponse(getUserIdFromSession(headerAccessor), false, "Internal Server Error: " + e.getMessage());
        }
    }

    /**
     * 방 연결 요청 (roomId를 URL 경로에서 받는 버전)
     * 
     *
     * 변경사항:
     * - @DestinationVariable 로 roomId 수신
     * - RoomJoinRequest 사용 (기존 DTO 활용)
     * - RoomConnectionService 위임
     */
    @MessageMapping("/room/{roomId}/connect")
    public void connectRoomWithPath(@DestinationVariable String roomId, 
                            @Payload(required = false) RoomJoinRequest request, 
                            SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String sessionId = headerAccessor.getSessionId();
            String accessToken = getAccessTokenFromHeader(headerAccessor);

            if (userId == null || "unknown_user".equals(userId)) {
                sendConnectResponse("unknown", false, "User authentication failed");
                return;
            }

            // 요청 객체가 없는 경우 (비밀번호 없는 방) 빈 객체 생성
            if (request == null) {
                request = new RoomJoinRequest();
            }
            request.setRoomId(roomId);

            // 통합 로직 호출
            RoomConnectResponse response = roomConnectionService.connectToRoom(userId, sessionId, roomId, request);

            // 결과 전송
            messagingTemplate.convertAndSend("/topic/connect-response/" + userId, response);

            // 개인 토픽 라우팅용 토큰 저장 (있을 경우)
            try {
                RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
                if (player != null && accessToken != null && !accessToken.isEmpty()) {
                    player.setAccessToken(accessToken);
                    redisRoomRepository.addPlayer(roomId, player);
                }
            } catch (Exception ex) {
                log.warn("Failed to persist accessToken for userId: {} in roomId: {}", userId, roomId, ex);
            }
            
            // 주의: 입장 알림(broadcast)은 roomConnectionService 내부에서 수행됨

        } catch (Exception e) {
            log.error("Error connecting to room", e);
            sendConnectResponse(getUserIdFromSession(headerAccessor), false, "Internal Server Error");
        }
    }

    /**
     * 채팅 메시지 전송
     * /app/room/{roomId}/chat
     */
    @MessageMapping("/room/{roomId}/chat")
    public void sendChat(@DestinationVariable String roomId, 
                         @Payload String message,
                         SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);

            Map<String, Object> chatMessage = new HashMap<>();
            chatMessage.put("type", "CHAT");
            chatMessage.put("roomId", roomId);
            chatMessage.put("userId", userId);
            chatMessage.put("content", message);
            chatMessage.put("timestamp", LocalDateTime.now().toString());

            messagingTemplate.convertAndSend("/topic/room/" + roomId, chatMessage);

            log.debug("Chat message from {} in room {}: {}", userId, roomId, message);

        } catch (Exception e) {
            log.error("Error sending chat message", e);
        }
    }

    /**
     * 게임 시작
     * /app/rooms/start/{roomId}
     */
    @MessageMapping("/rooms/start/{roomId}")
    public void startGame(@DestinationVariable String roomId,
                          SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            log.info("🎮 게임 시작 요청 - roomId: {}, userId: {}", roomId, userId);
            
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            if (roomInfo == null) {
                log.warn("❌ Room {} not found", roomId);
                return;
            }

            // 방장 확인
            if (!roomInfo.getHostId().equals(userId)) {
                log.warn("❌ User {} is not the room owner of {} (actual host: {})", userId, roomId, roomInfo.getHostId());
                return;
            }

            // 게임 상태 변경
            log.info("✅ 게임 상태 변경: {} -> INGAME", roomInfo.getStatus());
            roomInfo.setStatus(RoomStatus.INGAME);
            redisRoomRepository.saveRoomInfo(roomId, roomInfo);

            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty()) {
                log.warn("❌ Room {} has no players to start the game", roomId);
                return;
            }
            log.info("✅ 플레이어 수: {}", players.size());

            Map<String, String> assignedRoles = assignRoles(roomId, players);
            Map<String, String> alienPartners = resolveAlienPartners(assignedRoles);
            broadcastGameStart(roomId, assignedRoles, alienPartners);
            log.info("✅ 역할 배정 완료");

            // 모든 플레이어 목록 브로드캐스트 (드롭다운 선택용)
            List<String> playerIds = new ArrayList<>(players.keySet());
            messagingTemplate.convertAndSend("/topic/room/" + roomId,
                Map.of("type", "PLAYER_LIST", "players", playerIds)
            );
            log.info("✅ 플레이어 목록 브로드캐스트: {}", playerIds);

            // 기존 게임 시작 알림 유지 (상태 전파)
            Map<String, Object> gameStartMsg = new HashMap<>();
            gameStartMsg.put("type", "GAME_START_BROADCAST");
            gameStartMsg.put("message", "Game started!");
            gameStartMsg.put("status", "INGAME");
            messagingTemplate.convertAndSend("/topic/room/" + roomId, gameStartMsg);
            log.info("✅ 게임 시작 알림 전송");

            // 초기 게임 페이즈 설정 (GamePhaseService 사용)
            gamePhaseService.initializeGamePhase(roomId);
            log.info("✅ 게임 페이즈 초기화 완료");

            log.info("🎮 게임 시작 완료 - roomId: {}", roomId);

        } catch (Exception e) {
            log.error("❌ 게임 시작 중 오류 - roomId: {}", roomId, e);
        }
    }

    private Map<String, String> assignRoles(String roomId, Map<String, RoomPlayer> players) {
        List<String> userIds = new ArrayList<>(players.keySet());
        Collections.shuffle(userIds);

        List<RoleStatus> rolePool = buildRolePool(userIds.size());
        Map<String, String> assignedRoles = new HashMap<>();

        for (int i = 0; i < userIds.size(); i++) {
            String uid = userIds.get(i);
            RoleStatus role = rolePool.get(i);

            RoomPlayer player = players.get(uid);
            player.setRole(role.name());
            redisRoomRepository.addPlayer(roomId, player);

            assignedRoles.put(uid, role.name());
        }

        return assignedRoles;
    }

    private List<RoleStatus> buildRolePool(int playerCount) {
        List<RoleStatus> roles = new ArrayList<>();

        // 6인 이하: ALIEN 1명, 7인 이상: ALIEN 2명
        int alienCount = playerCount >= 7 ? 2 : 1;
        for (int i = 0; i < alienCount; i++) {
            roles.add(RoleStatus.ALIEN);
        }

        // 고정 직업: SYSTEM_ENGINEER, VIDEO_ENGINEER, PIRATE 각 1명
        roles.add(RoleStatus.SYSTEM_ENGINEER);
        roles.add(RoleStatus.VIDEO_ENGINEER);
        roles.add(RoleStatus.PIRATE);

        // 나머지는 모두 HUMAN
        while (roles.size() < playerCount) {
            roles.add(RoleStatus.HUMAN);
        }

        Collections.shuffle(roles);
        return roles;
    }

    private Map<String, String> resolveAlienPartners(Map<String, String> assignedRoles) {
        List<String> aliens = new ArrayList<>();
        for (Map.Entry<String, String> entry : assignedRoles.entrySet()) {
            if (RoleStatus.ALIEN.name().equals(entry.getValue())) {
                aliens.add(entry.getKey());
            }
        }

        Map<String, String> partnerMap = new HashMap<>();
        if (aliens.size() == 2) {
            partnerMap.put(aliens.get(0), aliens.get(1));
            partnerMap.put(aliens.get(1), aliens.get(0));
        } else if (aliens.size() == 1) {
            partnerMap.put(aliens.get(0), "");
        }
        return partnerMap;
    }

    private void broadcastGameStart(String roomId, Map<String, String> assignedRoles, Map<String, String> alienPartners) {
        for (Map.Entry<String, String> entry : assignedRoles.entrySet()) {
            String uid = entry.getKey();
            String role = entry.getValue();
            String another = alienPartners.getOrDefault(uid, "");

            Map<String, Object> data = new HashMap<>();
            data.put("role", role);
            data.put("another", another);

            Map<String, Object> payload = new HashMap<>();
            payload.put("type", "GAME_START");
            payload.put("data", data);

            // ✅ 개인 토픽으로 전송 (액세스 토큰 기반)
            String token = null;
            try {
                RoomPlayer p = redisRoomRepository.getPlayer(roomId, uid);
                if (p != null) token = p.getAccessToken();
            } catch (Exception ex) {
                log.warn("Failed to load accessToken for userId: {} in roomId: {}", uid, roomId, ex);
            }
            if (token != null && !token.isEmpty()) {
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + token, payload);
            } else {
                // Fallback: 기존 채널 유지 (임시)
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + uid, payload);
            }
            
            log.info("✅ Sent role to user: {}, role: {}", uid, role);
        }
    }

    /**
     * 게임 종료
     * /app/room/{roomId}/stop
     */
    @MessageMapping("/room/{roomId}/stop")
    public void stopGame(@DestinationVariable String roomId,
                         SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            if (roomInfo == null) {
                log.warn("Room {} not found", roomId);
                return;
            }

            // 방장 확인
            if (!roomInfo.getHostId().equals(userId)) {
                log.warn("User {} is not the room owner of {}", userId, roomId);
                return;
            }

            // 게임 상태 변경
            roomInfo.setStatus(RoomStatus.WAITING);
            redisRoomRepository.updateRoomInfo(roomId, roomInfo);

            // 게임 종료 이벤트 및 페이즈 정리
            Map<String, Object> gameEndMsg = new HashMap<>();
            gameEndMsg.put("type", "GAME_END");
            gameEndMsg.put("message", "Game ended!");
            gameEndMsg.put("status", "WAITING");
            messagingTemplate.convertAndSend("/topic/room/" + roomId, gameEndMsg);
            gamePhaseService.endGamePhase(roomId);

            log.info("Game stopped in room {}", roomId);

        } catch (Exception e) {
            log.error("Error stopping game", e);
        }
    }

    /**
     * 방 나가기
     * /app/room/{roomId}/leave
     * 
     * 변경사항:
     * - RoomService.leaveRoom()을 사용하여 호스트 승계, 방 삭제 등 통합 처리
     */
    @MessageMapping("/room/{roomId}/leave")
    public void leaveRoom(@DestinationVariable String roomId,
                          SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            
            // 통합 로직 호출 (호스트 위임, 방 삭제 체크, 브로드캐스트 포함)
            roomService.leaveRoom(roomId, userId);
            
            // 소켓 세션 맵핑 제거
            redisRoomRepository.removeSocketSession(headerAccessor.getSessionId());

            // 개인 응답 (성공 메시지)
            messagingTemplate.convertAndSend("/topic/leave-response/" + userId,
                Map.of("success", true, "message", "Successfully left the room")
            );

            log.info("User {} left room {}", userId, roomId);

        } catch (Exception e) {
            log.error("Error leaving room", e);
        }
    }

    @MessageMapping("/game/action/pirate/{roomId}")
    public void usePirate(@DestinationVariable String roomId,
                          @Payload Map<String, String> payload,
                          SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String targetUserId = payload.get("targetUserId");
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            log.info("🔫 밀항자 총 쏘기 요청 - userId: {}, targetUserId: {}, payload: {}", userId, targetUserId, payload);

            // 1. 기본 검증
            if (roomInfo == null) {
                log.warn("❌ 방이 존재하지 않음 - roomId: {}", roomId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "방이 존재하지 않습니다"));
                return;
            }

            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player == null) {
                log.warn("❌ 플레이어를 찾을 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "플레이어 정보를 찾을 수 없습니다"));
                return;
            }
            log.info("📋 플레이어 정보 - userId: {}, role: {}", userId, player.getRole());

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "사망한 플레이어는 능력을 사용할 수 없습니다"));
                return;
            }

            if (!RoleStatus.PIRATE.name().equals(player.getRole())) {
                log.warn("❌ 밀항자가 아님 - userId: {}, role: {}", userId, player.getRole());
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "밀항자만 사용할 수 있습니다"));
                return;
            }

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "사망한 플레이어는 능력을 사용할 수 없습니다"));
                return;
            }

            RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
            if (targetPlayer == null) {
                log.warn("❌ 대상 플레이어를 찾을 수 없음 - targetUserId: {}", targetUserId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "대상 플레이어를 찾을 수 없습니다"));
                return;
            }

            // 2. 페이즈 검증 (DAY만 가능)
            GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
            log.info("📅 페이즈 상태 - roomId: {}, phaseState: {}", roomId, phaseState);
            
            if (phaseState == null || !RoomPhases.DAY.equals(phaseState.phase)) {
                log.warn("❌ 낮 페이즈가 아님 - roomId: {}, phase: {}", roomId, phaseState != null ? phaseState.phase : "null");
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "총은 낮에만 사용 가능합니다"));
                return;
            }

            // 3. 이미 사용했는지 확인 (turn별로 체크)
            Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
            log.info("현재 턴의 액션들 - roomId: {}, turn: {}, actions: {}", roomId, phaseState.turn, actions != null ? actions.keySet() : "null");
            
            if (actions != null && actions.values().stream()
                    .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.PIRATE.name().equals(a.getRole()))) {
                log.warn("이미 총을 사용함 - userId: {}, turn: {}", userId, phaseState.turn);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "이미 총을 사용했습니다"));
                return;
            }

            // 4. Redis에 액션 저장
            RoomAction action = RoomAction.builder()
                    .userId(userId)
                    .role(RoleStatus.PIRATE.name())
                    .targetUserId(targetUserId)
                    .build();
            redisRoomRepository.saveAction(roomId, phaseState.turn, action);
            log.info("밀항자 총 쏘기 액션 저장됨 - userId: {}, targetUserId: {}, turn: {}", userId, targetUserId, phaseState.turn);

            // 5. 대상 플레이어 사망 처리
            targetPlayer.setAlive(false);
            redisRoomRepository.addPlayer(roomId, targetPlayer);
            log.info("💀 대상 플레이어 사망 처리 - targetUserId: {}, alive: false", targetUserId);

            // 6. 결과를 행위자에게만 개인 전송
            Map<String, Object> response = new HashMap<>();
            response.put("type", "PIRATE_SHOOT");
            response.put("targetUserId", targetUserId);
            response.put("success", true);
            
            // ✅ 개인 토픽으로 전송 (행위자에게만 결과 전달 - 액세스 토큰 기반)
            String accessToken = getAccessTokenFromHeader(headerAccessor);
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, response);
            log.info("✅ 밀항자 총 쏘기 결과 개인 전송 - actorUserId: {}, targetUserId: {}", userId, targetUserId);

            // 7. 모든 플레이어에게 사망 알림 (공용 토픽)
            Map<String, Object> deathNotification = new HashMap<>();
            deathNotification.put("type", "PLAYER_DEATH");
            Map<String, Object> deathData = new HashMap<>();
            deathData.put("userId", targetUserId);
            deathData.put("reason", "PIRATEKILL");
            deathData.put("scenario", "밀항자의 총에 의해 사망하였습니다.");
            deathNotification.put("data", deathData);
            
            messagingTemplate.convertAndSend("/topic/room/" + roomId, deathNotification);
            log.info("📢 플레이어 사망 알림 브로드캐스트 - targetUserId: {}, reason: PIRATEKILL", targetUserId);

        } catch (Exception e) {
            log.error("밀항자 총 쏘기 중 오류", e);
            try {
                String userId = getUserIdFromSession(headerAccessor);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                Map<String, Object> err = Map.of("type", "ACTION_FAILED", "message", "총 쏘기 중 오류 발생: " + e.getMessage());
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, err);
            } catch (Exception ex) {
                log.error("브로드캐스트 전송 실패", ex);
            }
        }
    }

    @MessageMapping("/game/action/cctv/{roomId}")
    public void useCCTV(@DestinationVariable String roomId,
                        @Payload Map<String, String> payload,
                        SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String targetUserId = payload.get("targetUserId");
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            log.info("🎥 CCTV 능력 사용 요청 - userId: {}, targetUserId: {}, payload: {}", userId, targetUserId, payload);

            // 1. 기본 검증
            if (roomInfo == null) {
                log.warn("❌ 방이 존재하지 않음 - roomId: {}", roomId);
                messagingTemplate.convertAndSend("/topic/room/" + roomId, 
                    Map.of("type", "ACTION_FAILED", "message", "방이 존재하지 않습니다"));
                return;
            }

            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player == null) {
                log.warn("❌ 플레이어를 찾을 수 없음 - userId: {}", userId);
                messagingTemplate.convertAndSend("/topic/room/" + roomId, 
                    Map.of("type", "ACTION_FAILED", "message", "플레이어 정보를 찾을 수 없습니다"));
                return;
            }
            log.info("📋 플레이어 정보 - userId: {}, role: {}", userId, player.getRole());

            if (!RoleStatus.VIDEO_ENGINEER.name().equals(player.getRole())) {
                log.warn("❌ 영상 엔지니어가 아님 - userId: {}, role: {}", userId, player.getRole());
                messagingTemplate.convertAndSend("/topic/room/" + roomId, 
                    Map.of("type", "ACTION_FAILED", "message", "영상 엔지니어만 사용할 수 있습니다"));
                return;
            }

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "사망한 플레이어는 능력을 사용할 수 없습니다"));
                return;
            }

            RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
            if (targetPlayer == null) {
                log.warn("❌ 대상 플레이어를 찾을 수 없음 - targetUserId: {}", targetUserId);
                messagingTemplate.convertAndSend("/topic/room/" + roomId, 
                    Map.of("type", "ACTION_FAILED", "message", "대상 플레이어를 찾을 수 없습니다"));
                return;
            }

            // 2. 페이즈 검증 (NIGHT만 가능)
            GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
            log.info("📅 페이즈 상태 - roomId: {}, phaseState: {}", roomId, phaseState);
            
            if (phaseState == null || !RoomPhases.NIGHT.equals(phaseState.phase)) {
                log.warn("❌ 밤 페이즈가 아님 - roomId: {}, phase: {}", roomId, phaseState != null ? phaseState.phase : "null");
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, 
                    Map.of("type", "ACTION_FAILED", "message", "CCTV는 밤에만 사용 가능합니다"));
                return;
            }

            // 3. 이미 사용했는지 확인 (turn별로 체크)
            Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
            log.info("현재 턴의 액션들 - roomId: {}, turn: {}, actions: {}", roomId, phaseState.turn, actions != null ? actions.keySet() : "null");
            
            if (actions != null && actions.values().stream()
                    .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.VIDEO_ENGINEER.name().equals(a.getRole()))) {
                log.warn("이미 CCTV를 사용함 - userId: {}, turn: {}", userId, phaseState.turn);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken,
                    Map.of("type", "ACTION_FAILED", "message", "이미 CCTV를 사용했습니다"));
                return;
            }

            // 4. Redis에 액션 저장
            RoomAction action = RoomAction.builder()
                    .userId(userId)
                    .role(RoleStatus.VIDEO_ENGINEER.name())
                    .targetUserId(targetUserId)
                    .build();
            redisRoomRepository.saveAction(roomId, phaseState.turn, action);
            log.info("CCTV 액션 저장됨 - userId: {}, targetUserId: {}, turn: {}", userId, targetUserId, phaseState.turn);

            // 5. 결과를 행위자에게만 개인 전송
            boolean isAlien = RoleStatus.ALIEN.name().equals(targetPlayer.getRole());
            Map<String, Object> response = new HashMap<>();
            response.put("type", "VIDEO_VIEW");
            response.put("targetUserId", targetUserId);
            response.put("isAlien", isAlien);
            
            // ✅ 개인 토픽으로 전송 (행위자에게만 결과 전달 - 액세스 토큰 기반)
            String accessToken = getAccessTokenFromHeader(headerAccessor);
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, response);
            log.info("✅ CCTV 결과 개인 전송 - actorUserId: {}, targetUserId: {}, isAlien: {}", userId, targetUserId, isAlien);

        } catch (Exception e) {
            log.error("CCTV 능력 사용 중 오류", e);
            try {
                Map<String, Object> err = Map.of("type", "ACTION_FAILED", "message", "CCTV 사용 중 오류 발생: " + e.getMessage());
                messagingTemplate.convertAndSend("/topic/room/" + roomId, err);
            } catch (Exception ex) {
                log.error("브로드캐스트 전송 실패", ex);
            }
        }
    }

    /**
     * 헬퍼 메서드: 세션에서 사용자 ID 추출
     */
    private String getUserIdFromSession(SimpMessageHeaderAccessor headerAccessor) {
        // Principal에서 사용자 정보 추출
        if (headerAccessor.getUser() != null) {
            return headerAccessor.getUser().getName();
        }
        
        // SessionAttribute에서 추출 (fallback)
        Map<String, Object> sessionAttributes = headerAccessor.getSessionAttributes();
        if (sessionAttributes != null && sessionAttributes.containsKey("userId")) {
            return (String) sessionAttributes.get("userId");
        }
        
        log.warn("Could not extract userId from session");
        return "unknown_user";
    }

    /**
     * 상태 요청 (공개 + 개인)
     * /app/room/{roomId}/status-request -> /topic/room/{roomId} (공개) + /topic/room/{roomId}/{accessToken} (개인)
     */
    @MessageMapping("/room/{roomId}/status-request")
    public void requestStatus(@DestinationVariable String roomId, SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            log.info("📊 상태 요청 - userId: {}, roomId: {}", userId, roomId);
            
            // 1. GAME_STATUS 공개 브로드캐스트 (모든 클라이언트)
            Map<String, Object> statusMsg = buildGameStatusMessage(roomId);
            messagingTemplate.convertAndSend("/topic/room/" + roomId, statusMsg);
            log.info("✅ GAME_STATUS 전송 완료");
            
            // 2. IS_HOST 개인 전송 (요청한 사용자만)
            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player != null && player.getAccessToken() != null && !player.getAccessToken().isEmpty()) {
                RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
                boolean isHost = roomInfo != null && roomInfo.getHostId().equals(userId);
                
                Map<String, Object> hostStatus = new HashMap<>();
                hostStatus.put("type", "IS_HOST");
                hostStatus.put("isHost", isHost);
                
                String accessToken = player.getAccessToken();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, hostStatus);
                log.info("✅ IS_HOST 전송 - userId: {}, isHost: {}, destination: /topic/room/{}/{}", 
                         userId, isHost, roomId, accessToken);
            } else {
                log.warn("⚠️ 플레이어 또는 accessToken 없음 - userId: {}, roomId: {}", userId, roomId);
                if (player != null) {
                    log.warn("   플레이어 존재, accessToken: {}", player.getAccessToken());
                }
            }
            
        } catch (Exception e) {
            log.error("❌ 상태 요청 처리 실패 - roomId: {}", roomId, e);
        }
    }

    /**
     * 구독 직후 개인 상태 요청 (방장 여부)
     * /app/room/{roomId}/{accessToken}/status-request -> /topic/room/{roomId}/{accessToken}
     */
    @MessageMapping("/room/{roomId}/{accessToken}/status-request")
    public void requestPersonalStatus(@DestinationVariable String roomId, 
                                     @DestinationVariable String accessToken,
                                     SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            log.info("👤 개인 상태 요청 - userId: {}, roomId: {}", userId, roomId);
            
            // 방장 여부 확인
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            boolean isHost = roomInfo != null && roomInfo.getHostId().equals(userId);
            
            // 응답 메시지 구성
            Map<String, Object> response = new HashMap<>();
            response.put("type", "IS_HOST");
            response.put("isHost", isHost);
            
            // 개인 토픽으로 응답
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, response);
            log.info("✅ 개인 상태 응답 - userId: {}, isHost: {}", userId, isHost);
            
        } catch (Exception e) {
            log.error("개인 상태 요청 처리 실패 - roomId: {}", roomId, e);
        }
    }

    /**
     * GAME_STATUS 메시지 구성 헬퍼 메서드
     */
    private Map<String, Object> buildGameStatusMessage(String roomId) {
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
     * 헬퍼 메서드: 헤더에서 액세스 토큰 추출 (Bearer 지원)
     */
    private String getAccessTokenFromHeader(SimpMessageHeaderAccessor headerAccessor) {
        try {
            String auth = headerAccessor.getFirstNativeHeader("Authorization");
            if (auth != null) {
                if (auth.startsWith("Bearer ")) {
                    return auth.substring(7);
                }
                return auth; // 비표준 포맷 지원
            }
            String token = headerAccessor.getFirstNativeHeader("accessToken");
            if (token != null && !token.isEmpty()) {
                return token;
            }
            Map<String, Object> sessionAttributes = headerAccessor.getSessionAttributes();
            if (sessionAttributes != null && sessionAttributes.containsKey("accessToken")) {
                Object t = sessionAttributes.get("accessToken");
                if (t instanceof String) return (String) t;
            }
        } catch (Exception e) {
            log.warn("Failed to extract access token from headers", e);
        }
        return "";
    }

    /**
     * 방 연결 응답 발송
     */
    private void sendConnectResponse(String userId, boolean success, String message) {
        messagingTemplate.convertAndSend("/topic/connect-response/" + userId,
            Map.of("success", success, "message", message)
        );
    }
}
