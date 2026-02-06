package com.project.controller;

import com.project.dto.action.TargetRequest;
import com.project.service.ActionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;
import java.security.Principal;

@Slf4j
@Controller
@RequiredArgsConstructor
public class ActionController {

    private final ActionService actionService;

    @MessageMapping("/game/action/pirate/{roomId}")
    public void pirate(@DestinationVariable String roomId, @Payload TargetRequest request, Principal principal) {
        actionService.handlePirate(roomId, principal.getName(), request.getTargetUserId());
    }

    @MessageMapping("/game/action/security/{roomId}")
    public void security(@DestinationVariable String roomId, @Payload TargetRequest request, Principal principal) {
        actionService.handleSecurity(roomId, principal.getName(), request.getTargetUserId());
    }

    @MessageMapping("/game/action/cctv/{roomId}")
    public void cctv(@DestinationVariable String roomId, @Payload TargetRequest request, Principal principal) {
        actionService.handleCctv(roomId, principal.getName(), request.getTargetUserId());
    }

    @MessageMapping("/game/action/alien/{roomId}")
    public void alien(@DestinationVariable String roomId, @Payload TargetRequest request, Principal principal) {
        actionService.handleAlien(roomId, principal.getName(), request.getTargetUserId());
    }
}
