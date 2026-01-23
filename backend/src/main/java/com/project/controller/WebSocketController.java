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
import com.project.dto.room.IsHostDto;
import com.project.dto.room.LeaveResponseDto;
import com.project.dto.room.PlayerListDto;
import com.project.dto.room.GameEndDto;
import com.project.dto.game.GameStartDto;
import com.project.dto.game.ActionFailedDto;
import com.project.dto.game.ActionRequestDto;
import com.project.dto.game.PirateShootDto;
import com.project.dto.game.VideoViewDto;
import com.project.dto.game.PlayerDeathDto;
import com.project.dto.game.GameStartBroadcastDto;
import com.project.dto.game.GameStatusDto;
import com.project.repository.RedisRoomRepository;
import com.project.service.GamePhaseService;
import com.project.service.RoomConnectionService;
import com.project.service.RoomService;
import com.project.service.RoomBroadcastService;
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
    private final RoomBroadcastService roomBroadcastService;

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

            log.info("🔗 /app/room/connect 수신 - userId: {}, sessionId: {}, roomId: {}, accessToken: {}", 
                     userId, sessionId, roomId, accessToken != null && !accessToken.isEmpty() ? "EXISTS" : "NULL");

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
            
            log.info("🔗 /app/room/{}/connect 수신 - userId: {}, sessionId: {}, accessToken: {}", 
                     roomId, userId, sessionId, accessToken != null && !accessToken.isEmpty() ? "EXISTS" : "NULL");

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
                    log.info("✅ accessToken 저장 완료 - userId: {}, roomId: {}", userId, roomId);
                } else {
                    log.warn("⚠️ accessToken 저장 실패 - userId: {}, roomId: {}, player: {}, token: {}", 
                             userId, roomId, player != null ? "EXISTS" : "NULL", 
                             accessToken != null && !accessToken.isEmpty() ? "EXISTS" : "NULL");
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

            ChatMessageDto chatMessage = ChatMessageDto.builder()
                .type("CHAT")
                .roomId(roomId)
                .userId(userId)
                .content(message)
                .timestamp(LocalDateTime.now().toString())
                .build();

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
                sendActionFailed(userId, roomId, "방을 찾을 수 없습니다.");
                return;
            }

            // 방장 확인
            if (!roomInfo.getHostId().equals(userId)) {
                log.warn("❌ User {} is not the room owner of {} (actual host: {})", userId, roomId, roomInfo.getHostId());
                sendActionFailed(userId, roomId, "방장만 게임을 시작할 수 있습니다.");
                return;
            }

            Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
            if (players == null || players.isEmpty()) {
                log.warn("❌ Room {} has no players to start the game", roomId);
                sendActionFailed(userId, roomId, "게임을 시작할 플레이어가 없습니다.");
                return;
            }

            // 모든 비호스트 플레이어가 준비 완료인지 확인
            long readyCount = players.values().stream()
                .peek(p -> log.info("  - 플레이어: userId={}, isReady={}, isHost={}", p.getUserId(), p.isReady(), p.getUserId().equals(roomInfo.getHostId())))
                .filter(p -> !p.getUserId().equals(roomInfo.getHostId()))
                .peek(p -> log.info("    (호스트 제외) userId={}, isReady={}", p.getUserId(), p.isReady()))
                .count();
            
            long notReadyCount = players.values().stream()
                .filter(p -> !p.getUserId().equals(roomInfo.getHostId()))
                .filter(p -> !p.isReady())
                .count();
            
            log.info("📊 준비 상태 확인: 호스트 제외 플레이어={}, 준비완료={}, 미준비={}", 
                     readyCount, readyCount - notReadyCount, notReadyCount);
            
            if (notReadyCount > 0) {
                log.warn("❌ 모든 플레이어가 준비되지 않음 - 미준비 인원: {} - roomId: {}", notReadyCount, roomId);
                sendActionFailed(userId, roomId, "모든 플레이어가 준비 상태여야 게임을 시작할 수 있습니다. (" + notReadyCount + "명 미준비)");
                return;
            }

            // 게임 상태 변경
            log.info("✅ 게임 상태 변경: {} -> INGAME", roomInfo.getStatus());
            roomInfo.setStatus(RoomStatus.INGAME);
            redisRoomRepository.saveRoomInfo(roomId, roomInfo);

            log.info("✅ 플레이어 수: {}", players.size());

            Map<String, String> assignedRoles = assignRoles(roomId, players);
            Map<String, String> alienPartners = resolveAlienPartners(assignedRoles);
            broadcastGameStart(roomId, assignedRoles, alienPartners);
            log.info("✅ 역할 배정 완료");

            // 모든 플레이어 목록 브로드캐스트 (드롭다운 선택용)
            List<String> playerIds = new ArrayList<>(players.keySet());
            PlayerListDto playerListDto = PlayerListDto.builder()
                .type("PLAYER_LIST")
                .players(playerIds)
                .build();
            messagingTemplate.convertAndSend("/topic/room/" + roomId, playerListDto);
            log.info("✅ 플레이어 목록 브로드캐스트: {}", playerIds);

            // 기존 게임 시작 알림 유지 (상태 전파)
            GameStartBroadcastDto gameStartMsg = GameStartBroadcastDto.builder()
                .type("GAME_START_BROADCAST")
                .message("Game started!")
                .status("INGAME")
                .build();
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

            GameStartDto.GameStartData data = GameStartDto.GameStartData.builder()
                .role(role)
                .another(another)
                .build();

            GameStartDto payload = GameStartDto.builder()
                .type("GAME_START")
                .data(data)
                .build();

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
            GameEndDto gameEndDto = GameEndDto.builder()
                .type("GAME_END")
                .message("Game ended!")
                .status("WAITING")
                .build();
            messagingTemplate.convertAndSend("/topic/room/" + roomId, gameEndDto);
            gamePhaseService.endGamePhase(roomId);

            log.info("Game stopped in room {}", roomId);

        } catch (Exception e) {
            log.error("Error stopping game", e);
        }
    }

    /**
     * 준비 상태 토글
     * /app/room/ready/{roomId}
     */
    @MessageMapping("/room/ready/{roomId}")
    public void toggleReady(@DestinationVariable String roomId,
                           SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            log.info("🔄 준비 상태 토글 요청 - roomId: {}, userId: {}", roomId, userId);

            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            if (roomInfo == null) {
                log.warn("❌ Room {} not found", roomId);
                return;
            }

            // 호스트는 준비 상태 변경 불가
            if (roomInfo.getHostId().equals(userId)) {
                log.warn("❌ 호스트는 준비 상태를 변경할 수 없음 - userId: {}", userId);
                return;
            }

            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player == null) {
                log.warn("❌ 플레이어를 찾을 수 없음 - userId: {}", userId);
                return;
            }

            // 준비 상태 토글
            player.setReady(!player.isReady());
            redisRoomRepository.addPlayer(roomId, player);
            log.info("✅ 준비 상태 변경 - userId: {}, isReady: {}", userId, player.isReady());

            // GAME_STATUS 브로드캐스트
            roomBroadcastService.broadcastGameStatusOnConnect(roomId);

        } catch (Exception e) {
            log.error("❌ 준비 상태 토글 중 오류 - roomId: {}", roomId, e);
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
            
            // ⚠️ 중요: 소켓 세션 제거하여 자동 disconnect 이벤트 시 중복 처리 방지
            redisRoomRepository.removeSocketSession(headerAccessor.getSessionId());
            log.info("🔓 소켓 세션 제거 - sessionId: {}, userId: {}", headerAccessor.getSessionId(), userId);

            // 개인 응답 (성공 메시지)
            LeaveResponseDto response = LeaveResponseDto.builder()
                .success(true)
                .message("Successfully left the room")
                .build();

            messagingTemplate.convertAndSend("/topic/leave-response/" + userId, response);

            log.info("User {} left room {}", userId, roomId);

        } catch (Exception e) {
            log.error("Error leaving room", e);
        }
    }

    @MessageMapping("/game/action/pirate/{roomId}")
    public void usePirate(@DestinationVariable String roomId,
                          @Payload ActionRequestDto payload,
                          SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String targetUserId = payload.getTargetUserId();
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            log.info("🔫 밀항자 총 쏘기 요청 - userId: {}, targetUserId: {}, payload: {}", userId, targetUserId, payload);

            // 1. 기본 검증
            if (roomInfo == null) {
                log.warn("❌ 방이 존재하지 않음 - roomId: {}", roomId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("방이 존재하지 않습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player == null) {
                log.warn("❌ 플레이어를 찾을 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("플레이어 정보를 찾을 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }
            log.info("📋 플레이어 정보 - userId: {}, role: {}", userId, player.getRole());

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("사망한 플레이어는 능력을 사용할 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            if (!RoleStatus.PIRATE.name().equals(player.getRole())) {
                log.warn("❌ 밀항자가 아님 - userId: {}, role: {}", userId, player.getRole());
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("밀항자만 사용할 수 있습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("사망한 플레이어는 능력을 사용할 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
            if (targetPlayer == null) {
                log.warn("❌ 대상 플레이어를 찾을 수 없음 - targetUserId: {}", targetUserId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("대상 플레이어를 찾을 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            // 2. 페이즈 검증 (DAY만 가능)
            GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
            log.info("📅 페이즈 상태 - roomId: {}, phaseState: {}", roomId, phaseState);
            
            if (phaseState == null || !RoomPhases.DAY.equals(phaseState.phase)) {
                log.warn("❌ 낮 페이즈가 아님 - roomId: {}, phase: {}", roomId, phaseState != null ? phaseState.phase : "null");
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("총은 낮에만 사용 가능합니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            // 3. 이미 사용했는지 확인 (turn별로 체크)
            Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
            log.info("현재 턴의 액션들 - roomId: {}, turn: {}, actions: {}", roomId, phaseState.turn, actions != null ? actions.keySet() : "null");
            
            if (actions != null && actions.values().stream()
                    .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.PIRATE.name().equals(a.getRole()))) {
                log.warn("이미 총을 사용함 - userId: {}, turn: {}", userId, phaseState.turn);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("이미 총을 사용했습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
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
            PirateShootDto pirateShootDto = PirateShootDto.builder()
                .type("PIRATE_SHOOT")
                .targetUserId(targetUserId)
                .success(true)
                .build();
            
            // ✅ 개인 토픽으로 전송 (행위자에게만 결과 전달 - 액세스 토큰 기반)
            String accessToken = getAccessTokenFromHeader(headerAccessor);
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, pirateShootDto);
            log.info("✅ 밀항자 총 쏘기 결과 개인 전송 - actorUserId: {}, targetUserId: {}", userId, targetUserId);

            // 7. 모든 플레이어에게 사망 알림 (공용 토픽)
            PlayerDeathDto.PlayerDeathData deathData = PlayerDeathDto.PlayerDeathData.builder()
                .userId(targetUserId)
                .reason("PIRATEKILL")
                .scenario("밀항자의 총에 의해 사망하였습니다.")
                .build();
            
            PlayerDeathDto deathDto = PlayerDeathDto.builder()
                .type("PLAYER_DEATH")
                .data(deathData)
                .build();
            
            messagingTemplate.convertAndSend("/topic/room/" + roomId, deathDto);
            log.info("📢 플레이어 사망 알림 브로드캐스트 - targetUserId: {}, reason: PIRATEKILL", targetUserId);

        } catch (Exception e) {
            log.error("밀항자 총 쏘기 중 오류", e);
            try {
                String userId = getUserIdFromSession(headerAccessor);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("총 쏘기 중 오류 발생: " + e.getMessage())
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
            } catch (Exception ex) {
                log.error("브로드캐스트 전송 실패", ex);
            }
        }
    }

    @MessageMapping("/game/action/cctv/{roomId}")
    public void useCCTV(@DestinationVariable String roomId,
                        @Payload ActionRequestDto payload,
                        SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String targetUserId = payload.getTargetUserId();
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            log.info("🎥 CCTV 능력 사용 요청 - userId: {}, targetUserId: {}, payload: {}", userId, targetUserId, payload);

            // 1. 기본 검증
            if (roomInfo == null) {
                log.warn("❌ 방이 존재하지 않음 - roomId: {}", roomId);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("방이 존재하지 않습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId, failedDto);
                return;
            }

            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
            if (player == null) {
                log.warn("❌ 플레이어를 찾을 수 없음 - userId: {}", userId);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("플레이어 정보를 찾을 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId, failedDto);
                return;
            }
            log.info("📋 플레이어 정보 - userId: {}, role: {}", userId, player.getRole());

            if (!RoleStatus.VIDEO_ENGINEER.name().equals(player.getRole())) {
                log.warn("❌ 영상 엔지니어가 아님 - userId: {}, role: {}", userId, player.getRole());
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("영상 엔지니어만 사용할 수 있습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId, failedDto);
                return;
            }

            // 생존 여부 확인
            if (!player.isAlive()) {
                log.warn("❌ 사망한 플레이어는 능력을 사용할 수 없음 - userId: {}", userId);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("사망한 플레이어는 능력을 사용할 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
            if (targetPlayer == null) {
                log.warn("❌ 대상 플레이어를 찾을 수 없음 - targetUserId: {}", targetUserId);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("대상 플레이어를 찾을 수 없습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId, failedDto);
                return;
            }

            // 2. 페이즈 검증 (NIGHT만 가능)
            GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
            log.info("📅 페이즈 상태 - roomId: {}, phaseState: {}", roomId, phaseState);
            
            if (phaseState == null || !RoomPhases.NIGHT.equals(phaseState.phase)) {
                log.warn("❌ 밤 페이즈가 아님 - roomId: {}, phase: {}", roomId, phaseState != null ? phaseState.phase : "null");
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("CCTV는 밤에만 사용 가능합니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
                return;
            }

            // 3. 이미 사용했는지 확인 (turn별로 체크)
            Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
            log.info("현재 턴의 액션들 - roomId: {}, turn: {}, actions: {}", roomId, phaseState.turn, actions != null ? actions.keySet() : "null");
            
            if (actions != null && actions.values().stream()
                    .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.VIDEO_ENGINEER.name().equals(a.getRole()))) {
                log.warn("이미 CCTV를 사용함 - userId: {}, turn: {}", userId, phaseState.turn);
                String accessToken = getAccessTokenFromHeader(headerAccessor);
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("이미 CCTV를 사용했습니다")
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, failedDto);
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
            VideoViewDto videoViewDto = VideoViewDto.builder()
                .type("VIDEO_VIEW")
                .targetUserId(targetUserId)
                .isAlien(isAlien)
                .build();
            
            // ✅ 개인 토픽으로 전송 (행위자에게만 결과 전달 - 액세스 토큰 기반)
            String accessToken = getAccessTokenFromHeader(headerAccessor);
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, videoViewDto);
            log.info("✅ CCTV 결과 개인 전송 - actorUserId: {}, targetUserId: {}, isAlien: {}", userId, targetUserId, isAlien);

        } catch (Exception e) {
            log.error("CCTV 능력 사용 중 오류", e);
            try {
                ActionFailedDto failedDto = ActionFailedDto.builder()
                    .type("ACTION_FAILED")
                    .message("CCTV 사용 중 오류 발생: " + e.getMessage())
                    .build();
                messagingTemplate.convertAndSend("/topic/room/" + roomId, failedDto);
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
     * 액션 실패 메시지 전송 (호스트의 개인 토픽으로)
     */
    private void sendActionFailed(String hostId, String roomId, String message) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, hostId);
        String destination = player != null && player.getAccessToken() != null && !player.getAccessToken().isEmpty()
            ? "/topic/room/" + roomId + "/" + player.getAccessToken()
            : "/topic/room/" + roomId + "/" + hostId;
        
        ActionFailedDto failureDto = ActionFailedDto.builder()
            .type("ACTION_FAILED")
            .message(message)
            .build();
        
        messagingTemplate.convertAndSend(destination, failureDto);
        log.warn("❌ ACTION_FAILED 전송 - destination: {}, message: {}", destination, message);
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
            
            RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);

            // accessToken 추출 (player map 또는 header에서)
            String accessToken = null;
            if (player != null && player.getAccessToken() != null && !player.getAccessToken().isEmpty()) {
                accessToken = player.getAccessToken();
            } else {
                // Fallback: 헤더에서 accessToken 추출
                accessToken = getAccessTokenFromHeader(headerAccessor);
                // 추출된 토큰을 Redis에 채워 넣어 이후 방송/요청에서도 사용
                if (player != null && accessToken != null && !accessToken.isEmpty()) {
                    player.setAccessToken(accessToken);
                    redisRoomRepository.addPlayer(roomId, player);
                    log.info("✅ accessToken 보완 저장 - userId: {}, roomId: {}", userId, roomId);
                }
            }

            // 1. GAME_STATUS를 개인 토픽으로 전송 (요청한 사용자만)
            if (accessToken != null && !accessToken.isEmpty()) {
                GameStatusDto statusMsg = buildGameStatusDto(roomId);
                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, statusMsg);
                log.info("✅ [requestStatus] GAME_STATUS 개인전송 - roomId: {}, userId: {}, destination: /topic/room/{}/{}", roomId, userId, roomId, accessToken);
            }

            // 2. IS_HOST 개인 전송 (요청한 사용자만)
            if (accessToken != null && !accessToken.isEmpty()) {
                RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
                boolean isHost = roomInfo != null && roomInfo.getHostId().equals(userId);

                IsHostDto hostDto = IsHostDto.builder()
                    .type("IS_HOST")
                    .isHost(isHost)
                    .build();

                messagingTemplate.convertAndSend("/topic/room/" + roomId + "/" + accessToken, hostDto);
                log.info("✅ IS_HOST 전송 - userId: {}, isHost: {}, destination: /topic/room/{}/{}",
                         userId, isHost, roomId, accessToken);
            } else {
                log.warn("⚠️ accessToken을 찾을 수 없음 - userId: {}, roomId: {}", userId, roomId);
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
            IsHostDto response = IsHostDto.builder()
                .type("IS_HOST")
                .isHost(isHost)
                .build();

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
    private GameStatusDto buildGameStatusDto(String roomId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);

        List<GameStatusDto.UserInfo> userList = new ArrayList<>();
        if (allPlayers != null) {
            for (RoomPlayer player : allPlayers.values()) {
                GameStatusDto.UserInfo userInfo = GameStatusDto.UserInfo.builder()
                    .userId(player.getUserId())
                    .nickName(player.getNickname())
                    .isReady(null)  // 차후 구현
                    .status(null)   // 차후 구현
                    .build();
                userList.add(userInfo);
            }
        }

        GameStatusDto.GameStatusData data = GameStatusDto.GameStatusData.builder()
            .hostId(roomInfo != null ? roomInfo.getHostId() : null)
            .title(roomInfo != null ? roomInfo.getTitle() : null)
            .currentUsers(allPlayers != null ? allPlayers.size() : 0)
            .maxUsers(roomInfo != null ? roomInfo.getMaxUsers() : 0)
            .status(roomInfo != null ? roomInfo.getStatus().name() : "UNKNOWN")
            .userList(userList)
            .build();

        return GameStatusDto.builder()
            .type("GAME_STATUS")
            .data(data)
            .build();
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
        RoomConnectResponse response = RoomConnectResponse.builder()
            .success(success)
            .message(message)
            .roomId(null)
            .isHost(false)
            .build();

        messagingTemplate.convertAndSend("/topic/connect-response/" + userId, response);
    }
}
