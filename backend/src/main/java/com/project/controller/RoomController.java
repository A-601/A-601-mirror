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
import com.project.service.RoomService;
import com.project.service.RoomBroadcastService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@Slf4j
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Room", description = "Game Room Management")
public class RoomController {

    private final RoomService roomService;
    private final RoomBroadcastService roomBroadcastService;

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
    public ResponseEntity<RoomDetailResponse> getRoomInfo(@PathVariable String roomId,
          @AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(roomService.getRoomInfo(roomId, userDetails.getUser()));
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
    @MessageMapping("/room/leave/{roomId}")
    public void leaveRoomWS(@DestinationVariable String roomId, Principal principal) {
        roomService.handleLeaveRoomWS(roomId, principal.getName());
    }

    @MessageMapping("/room/ready/{roomId}")
    public void readyRoom(@DestinationVariable String roomId, Principal principal) {
        roomService.handleReady(roomId, principal.getName());
    }

    //TCP 메시지 이후 개선 사항
     @MessageMapping("/room/{roomId}/chat")
     public void sendChat(@DestinationVariable String roomId, @Payload String message, Principal principal) {
         String userId = principal.getName();
         roomBroadcastService.broadcastChatMessage(roomId, userId, message);
     }
}
