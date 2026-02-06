package com.project.controller;

import com.project.dto.game.GameRuleResponse;
import com.project.dto.game.GameStorageResponse;
import com.project.service.GameService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import java.security.Principal;

@RestController
@RequestMapping("/api/games")
@RequiredArgsConstructor
@Tag(name = "Game", description = "Game Information")
public class GameController {

    private final GameService gameService;

    @Operation(summary = "게임 룰 조회", description = "게임의 룰, 소개, 직업 설명을 반환합니다.")
    @GetMapping("/rules")
    public ResponseEntity<GameRuleResponse> getRules() {
        return ResponseEntity.ok(gameService.getRules());
    }

    @Operation(summary = "게임 S3 데이터 요청", description = "게임에 필요한 리소스 URL 등을 반환합니다.")
    @GetMapping("/storage")
    public ResponseEntity<GameStorageResponse> getStorage() {
        return ResponseEntity.ok(gameService.getStorage());
    }

    @MessageMapping("/rooms/start/{roomId}")
    public void startGame(@DestinationVariable String roomId, Principal principal) {
        gameService.startGame(roomId, principal.getName());
    }
    
    @MessageMapping("/room/{roomId}/stop")
    public void stopGame(@DestinationVariable String roomId, Principal principal) {
        gameService.stopGame(roomId, principal.getName());
    }
}
