package com.project.controller;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.dto.ChatMessageDto;
import com.project.dto.GamePhaseDto;
import com.project.dto.RoomConnectRequest;
import com.project.repository.RedisRoomRepository;
import com.project.service.GamePhaseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Controller;

import java.time.LocalDateTime;
import java.util.Map;

@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketController {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessageSendingOperations messagingTemplate;
    private final GamePhaseService gamePhaseService;

    /**
     * 방 연결 요청
     * /app/room/connect -> /topic/connect-response/{userId}
     */
    @MessageMapping("/room/connect")
    public void connectRoom(@Payload RoomConnectRequest request, SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String roomId = request.getRoomId();
            String password = request.getPassword();

            log.info("User {} attempting to join room {}", userId, roomId);

            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            if (roomInfo == null) {
                sendConnectResponse(userId, false, "방이 존재하지 않습니다");
                return;
            }

            // 비밀번호 확인
            if (roomInfo.getPassword() != null && !roomInfo.getPassword().isEmpty()) {
                if (!roomInfo.getPassword().equals(password)) {
                    sendConnectResponse(userId, false, "비밀번호가 틀렸습니다");
                    return;
                }
            }

            // 인원 확인
            int currentPlayers = redisRoomRepository.getAllPlayers(roomId).size();
            if (currentPlayers >= roomInfo.getMaxUsers()) {
                sendConnectResponse(userId, false, "방이 가득 찼습니다");
                return;
            }

            // 플레이어 추가
            RoomPlayer player = RoomPlayer.builder()
                    .userId(userId)
                    .status("ONLINE")
                    .socketSessionId(headerAccessor.getSessionId())
                    .build();
            
            redisRoomRepository.addPlayer(roomId, player);
            
            // 세션 맵핑 저장
            redisRoomRepository.saveSocketSession(headerAccessor.getSessionId(), roomId, userId);

            // 방장 여부 확인
            boolean isHost = roomInfo.getHostId().equals(userId);

            // 성공 응답 (roomId와 방장 여부 포함)
            messagingTemplate.convertAndSend("/topic/connect-response/" + userId,
                Map.of(
                    "success", true,
                    "message", "방 입장 성공",
                    "roomId", roomId,
                    "isHost", isHost
                )
            );

            // 방 구독자에게 사용자 입장 알림
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/user-joined",
                Map.of("userId", userId, "message", userId + " joined the room")
            );

            log.info("User {} successfully joined room {} (Host: {})", userId, roomId, isHost);

        } catch (Exception e) {
            log.error("Error connecting to room", e);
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
                    .roomId(roomId)
                    .userId(userId)
                    .content(message)
                    .timestamp(LocalDateTime.now())
                    .build();

            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/chat", chatMessage);

            log.debug("Chat message from {} in room {}: {}", userId, roomId, message);

        } catch (Exception e) {
            log.error("Error sending chat message", e);
        }
    }

    /**
     * 게임 시작
     * /app/room/{roomId}/start
     */
    @MessageMapping("/room/{roomId}/start")
    public void startGame(@DestinationVariable String roomId,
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
            roomInfo.setStatus("PLAYING");
            redisRoomRepository.updateRoomInfo(roomId, roomInfo);

            // 게임 시작 이벤트 발행
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/game-start",
                Map.of("message", "Game started!", "status", "PLAYING")
            );

            // 초기 게임 페이즈 설정 (GamePhaseService 사용)
            gamePhaseService.initializeGamePhase(roomId);

            log.info("Game started in room {}", roomId);

        } catch (Exception e) {
            log.error("Error starting game", e);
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
            roomInfo.setStatus("WAITING");
            redisRoomRepository.updateRoomInfo(roomId, roomInfo);

            // 게임 종료 이벤트 및 페이즈 정리
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/game-end",
                Map.of("message", "Game ended!", "status", "WAITING")
            );
            gamePhaseService.endGamePhase(roomId);

            log.info("Game stopped in room {}", roomId);

        } catch (Exception e) {
            log.error("Error stopping game", e);
        }
    }

    /**
     * 방 나가기
     * /app/room/{roomId}/leave
     */
    @MessageMapping("/room/{roomId}/leave")
    public void leaveRoom(@DestinationVariable String roomId,
                          SimpMessageHeaderAccessor headerAccessor) {
        try {
            String userId = getUserIdFromSession(headerAccessor);
            String sessionId = headerAccessor.getSessionId();

            // 플레이어 제거
            redisRoomRepository.removePlayer(roomId, userId);

            // 세션 맵핑 제거
            redisRoomRepository.removeSocketSession(sessionId);

            // 방 구독자에게 사용자 퇴장 알림
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/user-left",
                Map.of("userId", userId, "message", userId + " left the room")
            );

            // 개인 응답 (클라이언트는 /topic/leave-response/{userId} 구독)
            messagingTemplate.convertAndSend("/topic/leave-response/" + userId,
                Map.of("success", true, "message", "Successfully left the room")
            );

            log.info("User {} left room {}", userId, roomId);

        } catch (Exception e) {
            log.error("Error leaving room", e);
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
     * 방 연결 응답 발송
     */
    private void sendConnectResponse(String userId, boolean success, String message) {
        messagingTemplate.convertAndSend("/topic/connect-response/" + userId,
            Map.of("success", success, "message", message)
        );
    }
}
