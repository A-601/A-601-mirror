package com.project.controller;

import com.project.common.auth.CustomUserDetails;
import com.project.dto.room.RoomCheckJoinResponse;
import com.project.dto.room.RoomCheckTitleRequest;
import com.project.dto.room.RoomCheckTitleResponse;
import com.project.dto.room.RoomCreateRequest;
import com.project.dto.room.RoomCreateResponse;
import com.project.dto.room.RoomDetailResponse;
import com.project.dto.room.RoomJoinRequest;
import com.project.dto.room.RoomJoinResponse;
import com.project.dto.room.RoomUpdateRequest;
import com.project.dto.room.RoomListResponse;
import com.project.dto.socket.RoomIdRequest;
import com.project.service.RoomService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

import com.project.service.RoomConnectionService; // Import added
import com.project.dto.RoomConnectResponse; // Import added
import com.project.dto.ChatMessageDto; // Import added
import org.springframework.messaging.simp.SimpMessagingTemplate; // Import added
import java.time.LocalDateTime; // Import added

@Slf4j
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Room", description = "Game Room Management")
public class RoomController {

    private final RoomService roomService;
    private final RoomConnectionService roomConnectionService; // Injected
    private final SimpMessagingTemplate messagingTemplate; // Injected for Chat which is simple broadcast

    @Operation(summary = "방 목록 조회")
    @GetMapping("/rooms/list")
    public ResponseEntity<RoomListResponse> getRoomList(@RequestParam(defaultValue = "1") int page) {
        return ResponseEntity.ok(roomService.getRoomList(page, 6));
    }

    @Operation(summary = "방 검색")
    @GetMapping("/rooms/search")
    public ResponseEntity<RoomListResponse> searchRooms(@RequestParam String title, @RequestParam(defaultValue = "1") int page) {
        return ResponseEntity.ok(roomService.searchRooms(title, page, 6));
    }

    @Operation(summary = "방 이름 중복체크")
    @PostMapping("/rooms/title")
    public ResponseEntity<RoomCheckTitleResponse> checkTitle(@RequestBody RoomCheckTitleRequest request) {
        return ResponseEntity.ok(roomService.checkTitle(request.getTitle()));
    }

    @Operation(summary = "방 생성")
    @PostMapping("/rooms")
    public ResponseEntity<RoomCreateResponse> createRoom(@RequestBody RoomCreateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(roomService.createRoom(request, userDetails.getUser()));
    }

    @Operation(summary = "방 설정 변경")
    @PatchMapping("/rooms")
    public ResponseEntity<RoomCreateResponse> updateRoom(@RequestBody RoomUpdateRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(roomService.updateRoom(request, userDetails.getUser()));
    }

    @Operation(summary = "방 참여 여부 확인")
    @GetMapping("/rooms/check/{roomId}")
    public ResponseEntity<RoomCheckJoinResponse> checkJoin(@PathVariable String roomId) {
        return ResponseEntity.ok(roomService.checkJoin(roomId));
    }

    @Operation(summary = "방 정보 조회")
    @GetMapping("/rooms/info/{roomId}")
    public ResponseEntity<RoomDetailResponse> getRoomInfo(@PathVariable String roomId) {
        return ResponseEntity.ok(roomService.getRoomInfo(roomId));
    }

    @Operation(summary = "방 참가")
    @PostMapping("/room/join/{roomId}")
    public ResponseEntity<RoomJoinResponse> joinRoom(
            @PathVariable String roomId,
            @RequestBody(required = false) RoomJoinRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {

        if (request == null) {
            request = new RoomJoinRequest();
        }

        RoomJoinResponse response = roomService.joinRoom(roomId, request, userDetails.getUser());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "방 나가기")
    @PostMapping("/room/leave/{roomId}")
    public ResponseEntity<Void> leaveRoom(@PathVariable String roomId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        roomService.leaveRoom(roomId, String.valueOf(userDetails.getUser().getId()));
        return ResponseEntity.ok().build();
    }

    // WebSocket Methods

    @MessageMapping("/room/{roomId}/status-request")
    public void statusRequest(@DestinationVariable String roomId, @Payload RoomIdRequest request, SimpMessageHeaderAccessor headerAccessor, Principal principal) {
        String accessToken = headerAccessor.getFirstNativeHeader("Authorization");
        if (accessToken != null && accessToken.startsWith("Bearer ")) {
            accessToken = accessToken.substring(7);
        }
        roomService.handleStatusRequest(roomId, request, accessToken, principal.getName());
    }

    @MessageMapping("/room/leave/{roomId}")
    public void leaveRoomWS(@DestinationVariable String roomId, @Payload RoomIdRequest request, Principal principal) {
        roomService.handleLeaveRoomWS(roomId, principal.getName());
    }

    @MessageMapping("/room/ready/{roomId}")
    public void readyRoom(@DestinationVariable String roomId, @Payload RoomIdRequest request, Principal principal) {
        roomService.handleReady(roomId, principal.getName());
    }

    @MessageMapping("/room/connect")
    public void connectRoom(@Payload RoomJoinRequest request, SimpMessageHeaderAccessor headerAccessor, Principal principal) {
        // Validation simplified, delegating to RoomConnectionService
        String userId = principal.getName();
        String sessionId = headerAccessor.getSessionId();
        String roomId = request != null ? request.getRoomId() : null;
        
        RoomConnectResponse response = roomConnectionService.connectToRoom(userId, sessionId, roomId, request);
        messagingTemplate.convertAndSend("/topic/connect-response/" + userId, response);
    }

    @MessageMapping("/room/{roomId}/connect")
    public void connectRoomWithPath(@DestinationVariable String roomId, @Payload(required = false) RoomJoinRequest request, SimpMessageHeaderAccessor headerAccessor, Principal principal) {
        String userId = principal.getName();
        String sessionId = headerAccessor.getSessionId();
        if (request == null) {
            request = new RoomJoinRequest();
        }
        request.setRoomId(roomId);

        RoomConnectResponse response = roomConnectionService.connectToRoom(userId, sessionId, roomId, request);
        messagingTemplate.convertAndSend("/topic/connect-response/" + userId, response);
    }

    // TCP 메시지 이후 개선 사항
    // @MessageMapping("/room/{roomId}/chat")
    // public void sendChat(@DestinationVariable String roomId, @Payload String message, Principal principal) {
    //     String userId = principal.getName();
    //     ChatMessageDto chatMessage = ChatMessageDto.builder()
    //             .type("CHAT")
    //             .roomId(roomId)
    //             .userId(userId)
    //             .content(message)
    //             .timestamp(LocalDateTime.now().toString())
    //             .build();
    //     messagingTemplate.convertAndSend("/topic/room/" + roomId, chatMessage);
    // }
}
