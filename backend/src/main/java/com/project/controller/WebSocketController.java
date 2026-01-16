package com.project.controller;

import com.project.dto.RoomConnectRequest;
import com.project.dto.RoomConnectResponse;
import com.project.service.GamePhaseService;
import com.project.service.RoomBroadcastService;
import com.project.service.RoomConnectionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Controller;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.HashMap;
import java.util.Map;

/**
 * WebSocket STOMP 메시지 핸들러
 *
 * 역할:
 * - 클라이언트에서 /app/*로 시작하는 메시지를 처리
 * - 방 연결, 채팅, 게임 이벤트 등을 처리
 * - 서비스 호출 후 결과를 클라이언트에게 반환
 *
 * 동작 원리:
 * 1. @MessageMapping: 클라이언트에서 보낸 메시지 수신 (/app/* 경로)
 * 2. @SendTo: 처리 결과를 특정 토픽으로 브로드캐스트
 * 3. 또는 개별 응답 발송 (/user/queue/*, /topic/*)
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class WebSocketController {

    private final RoomConnectionService roomConnectionService;
    private final RoomBroadcastService broadcastService;
    private final SimpMessagingTemplate messagingTemplate;
    private final GamePhaseService gamePhaseService;

    /**
     * 방 연결 요청 핸들러
     *
     * 클라이언트 요청:
     * client.send("/app/room/connect", {}, JSON.stringify({
     *   "roomId": "room-uuid-001",
     *   "password": "123"  // 또는 "" (공개 방)
     * }));
     *
     * 응답 수신:
     * client.subscribe("/user/queue/connect-response", (msg) => {
     *   const response = JSON.parse(msg.body);
     * });
     *
     * 응답 형식:
     * {
     *   "message": "참가 성공" | "비번이 틀렸습니다." | "이미 다 찬 방입니다.",
     *   "roomId": "room-uuid-001",
     *   "success": true | false
     * }
     *
     * 흐름:
     * 1. JWT 토큰에서 userId 추출 (StompChannelInterceptor에서 이미 검증됨)
     * 2. WebSocket 세션 ID 획득
     * 3. RoomConnectionService.connectToRoom() 호출
     * 4. 결과를 /user/{userId}/queue/connect-response로 전송
     *
     * @param request { roomId, password }
     * @param headerAccessor WebSocket 헤더 정보 (userId, sessionId 등)
     * @return RoomConnectResponse (JSON으로 자동 변환)
     */
    @MessageMapping("/room/connect")
    public void handleRoomConnect(
            RoomConnectRequest request,
            SimpMessageHeaderAccessor headerAccessor) {

        // 세션 속성에서 userId 가져오기 (StompChannelInterceptor에서 CONNECT 시 저장)
        String userId = (String) headerAccessor.getSessionAttributes().get("userId");
        
        if (userId == null) {
            log.error("❌ 세션에 userId가 없습니다. 인증이 아닙니다.");
            RoomConnectResponse response = RoomConnectResponse.builder()
                    .message("인증 실패: 사용자 정보를 찾을 수 없습니다.")
                    .success(false)
                    .build();
            // convertAndSendToUser는 작동하지 않으므로 그냥 리턴
            return;
        }

        // WebSocket 세션 ID
        String sessionId = headerAccessor.getSessionId();

        log.info("방 연결 요청 - userId: {}, roomId: {}, sessionId: {}",
                userId, request.getRoomId(), sessionId);

        try {
            RoomConnectResponse response = roomConnectionService.connectToRoom(userId, sessionId, request);
            log.info("방 연결 응답 - userId: {}, success: {}", userId, response.isSuccess());
            
            // 개인에게만 응답 전송 (userId 기반 topic)
            String destination = "/topic/connect-response/" + userId;
            log.info("🔔 개인 응답 전송 - destination: {}, userId: {}", destination, userId);
            
            messagingTemplate.convertAndSend(destination, response);
            log.info("✅ 메시지 전송 완료");

        } catch (Exception e) {
            log.error("방 연결 중 오류 - userId: {}, error: {}", userId, e.getMessage());
            RoomConnectResponse errorResponse = RoomConnectResponse.builder()
                    .message("방 연결 중 오류가 발생했습니다.")
                    .success(false)
                    .build();
            String destination = "/topic/connect-response/" + userId;
            messagingTemplate.convertAndSend(destination, errorResponse);
        }
    }

    /**
     * 채팅 메시지 핸들러
     *
     * 클라이언트 요청:
     * client.send("/app/room/room-uuid-001/chat", {},
     *   JSON.stringify("안녕하세요!"));
     *
     * 브로드캐스트:
     * 같은 방의 모든 클라이언트가 /topic/room/room-uuid-001/chat에서 수신
     *
     * @param content 채팅 메시지 내용
     * @param headerAccessor WebSocket 헤더 정보
     */
    @MessageMapping("/room/{roomId}/chat")
    public void handleChatMessage(
            @DestinationVariable String roomId,
            String content,
            SimpMessageHeaderAccessor headerAccessor) {

        // 세션 속성에서 userId 가져오기
        String userId = (String) headerAccessor.getSessionAttributes().get("userId");
        
        if (userId == null) {
            log.error("❌ 채팅 메시지 처리 실패: 세션에 userId가 없습니다.");
            return;
        }

        log.info("💬 채팅 메시지 수신 - userId: {}, roomId: {}, content: {}", userId, roomId, content);

        // 채팅 메시지 브로드캐스트 (모든 구독자가 수신)
        Map<String, Object> chatMessage = new HashMap<>();
        chatMessage.put("userId", userId);
        chatMessage.put("content", content);
        chatMessage.put("timestamp", System.currentTimeMillis());
        
        String destination = "/topic/room/" + roomId + "/chat";
        messagingTemplate.convertAndSend(destination, chatMessage);
        log.info("✅ 채팅 메시지 브로드캐스트 - destination: {}", destination);
    }

    /**
     * 방 나가기 요청 핸들러
     *
     * 클라이언트 요청:
     * client.send("/app/room/{roomId}/leave", {}, null);
     *
     * 응답 수신:
     * /topic/room/{roomId}/user-left 에서 모든 사용자가 알림 수신
     *
     * @param roomId 나갈 방 ID
     * @param headerAccessor WebSocket 헤더 정보
     */
    @MessageMapping("/room/{roomId}/leave")
    public void handleRoomLeave(
            @DestinationVariable String roomId,
            SimpMessageHeaderAccessor headerAccessor) {

        String userId = (String) headerAccessor.getSessionAttributes().get("userId");
        String sessionId = headerAccessor.getSessionId();
        
        if (userId == null) {
            log.error("❌ 방 나가기 처리 실패: 세션에 userId가 없습니다.");
            return;
        }

        log.info("👋 사용자가 방 나가기 요청 - userId: {}, roomId: {}, sessionId: {}", userId, roomId, sessionId);

        try {
            // 서비스에서 처리 (Redis 제거 + 브로드캐스트 + session 삭제)
            roomConnectionService.disconnectFromRoom(roomId, userId, sessionId);
            
            // 방 나가기 응답 전송
            Map<String, Object> leaveResponse = new HashMap<>();
            leaveResponse.put("event", "LEAVE_SUCCESS");
            leaveResponse.put("userId", userId);
            leaveResponse.put("roomId", roomId);
            leaveResponse.put("message", "방을 나갔습니다.");
            leaveResponse.put("timestamp", System.currentTimeMillis());
            
            // 현재 사용자에게만 전송
            String destination = "/topic/leave-response/" + userId;
            messagingTemplate.convertAndSend(destination, leaveResponse);
            log.info("✅ 방 나가기 응답 전송 완료 - userId: {}", userId);

        } catch (Exception e) {
            log.error("방 나가기 중 오류 - userId: {}, roomId: {}, error: {}", userId, roomId, e.getMessage());
        }
    }

    /**
     * 게임 시작 핸들러 (방장만 가능)
     *
     * 클라이언트 요청:
     * client.send("/app/room/{roomId}/start", {}, null);
     *
     * 브로드캐스트:
     * 같은 방의 모든 클라이언트가 /topic/room/{roomId}/game-start에서 수신
     *
     * @param roomId 게임을 시작할 방 ID
     * @param headerAccessor WebSocket 헤더 정보
     */
    @MessageMapping("/room/{roomId}/start")
    public void handleGameStart(
            @DestinationVariable String roomId,
            SimpMessageHeaderAccessor headerAccessor) {

        String userId = (String) headerAccessor.getSessionAttributes().get("userId");
        
        if (userId == null) {
            log.error("❌ 게임 시작 처리 실패: 세션에 userId가 없습니다.");
            return;
        }

        log.info("🎮 게임 시작 요청 - userId: {}, roomId: {}", userId, roomId);

        try {
            // 게임 시작 메시지 브로드캐스트
            Map<String, Object> gameStartMessage = new HashMap<>();
            gameStartMessage.put("event", "GAME_START");
            gameStartMessage.put("userId", userId);
            gameStartMessage.put("roomId", roomId);
            gameStartMessage.put("message", "게임 시작");
            gameStartMessage.put("timestamp", System.currentTimeMillis());
            
            String destination = "/topic/room/" + roomId + "/game-start";
            messagingTemplate.convertAndSend(destination, gameStartMessage);
            log.info("✅ 게임 시작 메시지 브로드캐스트 - destination: {}", destination);

            // Phase 순환 시작
            gamePhaseService.startGame(roomId);

        } catch (Exception e) {
            log.error("게임 시작 중 오류 - userId: {}, roomId: {}, error: {}", userId, roomId, e.getMessage());
        }
    }

    /**
     * 게임 종료 핸들러 (방장만 가능)
     *
     * 클라이언트 요청:
     * client.send("/app/room/{roomId}/stop", {}, null);
     *
     * 브로드캐스트:
     * 같은 방의 모든 클라이언트가 /topic/room/{roomId}/game-end에서 수신
     *
     * @param roomId 게임을 종료할 방 ID
     * @param headerAccessor WebSocket 헤더 정보
     */
    @MessageMapping("/room/{roomId}/stop")
    public void handleGameStop(
            @DestinationVariable String roomId,
            SimpMessageHeaderAccessor headerAccessor) {

        String userId = (String) headerAccessor.getSessionAttributes().get("userId");
        
        if (userId == null) {
            log.error("❌ 게임 종료 처리 실패: 세션에 userId가 없습니다.");
            return;
        }

        log.info("🛑 게임 종료 요청 - userId: {}, roomId: {}", userId, roomId);

        try {
            // Phase 순환 중단
            gamePhaseService.stopGame(roomId);
            log.info("✅ 게임 종료 완료 - roomId: {}", roomId);

        } catch (Exception e) {
            log.error("게임 종료 중 오류 - userId: {}, roomId: {}, error: {}", userId, roomId, e.getMessage());
        }
    }

    /**
     * WebSocket 연결 종료 감지 (자동 방 나가기)
     *
     * 클라이언트가 페이지를 닫거나 네트워크가 끊어질 때 자동으로 호출됨
     *
     * 동작 (Session 기반):
     * 1. SessionDisconnectEvent 감지
     * 2. sessionId 추출
     * 3. Redis에서 sessionId → SocketSessionInfo 조회
     * 4. 해당 방에서 사용자 제거 + 브로드캐스트 + session 정보 삭제
     *
     * @param event WebSocket 연결 종료 이벤트
     */
    @EventListener
    public void handleWebSocketDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        
        log.info("🔌 WebSocket 연결 종료 감지 - sessionId: {}", sessionId);

        try {
            // Session 기반으로 자동 처리
            roomConnectionService.disconnectFromRoom(sessionId);
            log.info("✅ 자동 방 나가기 처리 완료 (Session 기반) - sessionId: {}", sessionId);

        } catch (Exception e) {
            log.error("DISCONNECT 처리 중 오류 - sessionId: {}, error: {}", sessionId, e.getMessage());
        }
    }
}
