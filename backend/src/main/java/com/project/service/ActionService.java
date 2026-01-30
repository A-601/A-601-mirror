package com.project.service;

import com.project.domain.redis.RoomAction;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.MessageType; 
import com.project.domain.type.DeathReason; 
import com.project.dto.game.PirateShootDto;
import com.project.dto.action.AlienPickResponse;
import com.project.dto.game.PlayerDeathData;
import com.project.dto.game.PlayerDeathResponse;
import com.project.dto.action.VideoViewResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ActionService {

    private final RedisRoomRepository redisRoomRepository;
    private final RoomBroadcastService roomBroadcastService;
    private final GamePhaseService gamePhaseService;
    private final LiveKitService liveKitService;

    // 밀항자 (Pirate)
    public void handlePirate(String roomId, String userId, String targetUserId) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        
        // userId 기반 검증으로 편
        if (player == null) {
            return;
        }

        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            roomBroadcastService.sendActionFailed(roomId, userId, "방이 존재하지 않습니다");
            return;
        }

        if (!player.isAlive()) {
            roomBroadcastService.sendActionFailed(roomId, userId, "사망한 플레이어는 능력을 사용할 수 없습니다");
            return;
        }

        if (!RoleStatus.PIRATE.name().equals(player.getRole())) {
            roomBroadcastService.sendActionFailed(roomId, userId, "밀항자만 사용할 수 있습니다");
            return;
        }

        RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
        if (targetPlayer == null) {
            roomBroadcastService.sendActionFailed(roomId, userId, "대상 플레이어를 찾을 수 없습니다");
            return;
        }

        // Use RoomInfo as source of truth for current phase/turn
        if (roomInfo.getPhase() == null || !RoomPhases.DAY.equals(roomInfo.getPhase())) {
            roomBroadcastService.sendActionFailed(roomId, userId, "총은 낮에만 사용 가능합니다");
            return;
        }
        int currentTurn = roomInfo.getCurrentTurn();

        if (player.isHasUsedSkill()) {
             roomBroadcastService.sendActionFailed(roomId, userId, "이미 능력을 사용했습니다");
             return;
        }

        RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.PIRATE.name())
                .targetUserId(targetUserId)
                .build();
        redisRoomRepository.saveAction(roomId, currentTurn, action);

        // Kill Target
        targetPlayer.setAlive(false);
        redisRoomRepository.addPlayer(roomId, targetPlayer);

        // Update LiveKit permissions: block publish & subscribe for the killed participant
        try {
            boolean ok = liveKitService.blockParticipantPubSub(roomId, targetPlayer.getNickname(), false, true);
            log.info("LiveKit block for killed player {} in room {} => {}", targetUserId, roomId, ok);
        } catch (Exception e) {
            log.error("Error blocking LiveKit participant for killed player {}", targetUserId, e);
        }

        // Update Shooter Status
        player.setHasUsedSkill(true);
        redisRoomRepository.addPlayer(roomId, player);

        // Send Success to Actor
        PirateShootDto pirateShootDto = PirateShootDto.builder()
                .type("PIRATE_SHOOT")
                .targetUserId(targetUserId)
                .success(true)
                .build();
        roomBroadcastService.sendPrivateMessage("/topic/room/" + roomId + "/" + userId, pirateShootDto);

        // Broadcast Death
        PlayerDeathData deathData = PlayerDeathData.builder()
                .userId(targetUserId)
                .reason(DeathReason.PIRATEKILL)
                .scenario("밀항자의 총에 의해 사망하였습니다.")
                .build();

        roomBroadcastService.broadcastPlayerDeath(roomId, PlayerDeathResponse.builder()
                .type(MessageType.PLAYER_DEATH)
                .data(deathData)
                .build());
        
        // 1. Check Win Condition
        if (gamePhaseService.checkAndProcessWinCondition(roomId)) {
            return;
        }
        
        // 2. Schedule Skip to Night with small delay to allow death notification to propagate
        gamePhaseService.scheduleSkipToNight(roomId, 10000);
    }

    // 시스템 엔지니어
    public void handleSecurity(String roomId, String userId, String targetUserId) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player == null) return;

        if (!player.isAlive()) {
             roomBroadcastService.sendActionFailed(roomId, userId, "사망한 플레이어는 능력을 사용할 수 없습니다");
             return;
        }

        if (!RoleStatus.SYSTEM_ENGINEER.name().equals(player.getRole())) {
            roomBroadcastService.sendActionFailed(roomId, userId, "시스템 엔지니어만 사용할 수 있습니다");
            return;
        }

        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            roomBroadcastService.sendActionFailed(roomId, userId, "방이 존재하지 않습니다");
            return;
        }

        if (roomInfo.getPhase() == null || !RoomPhases.NIGHT.equals(roomInfo.getPhase())) {
            roomBroadcastService.sendActionFailed(roomId, userId, "방어 능력은 밤에만 사용 가능합니다");
            return;
        }

        int currentTurn = roomInfo.getCurrentTurn();

        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, currentTurn);
        if (actions != null && actions.values().stream()
                .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.SYSTEM_ENGINEER.name().equals(a.getRole()))) {
            roomBroadcastService.sendActionFailed(roomId, userId, "이미 방어 대상을 지목했습니다");
            return;
        }

        RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.SYSTEM_ENGINEER.name())
                .targetUserId(targetUserId)
                .build();
        redisRoomRepository.saveAction(roomId, currentTurn, action);

    }

    // 영상 엔지니어 (CCTV)
    public void handleCctv(String roomId, String userId, String targetUserId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            roomBroadcastService.sendActionFailed(roomId, userId, "방이 존재하지 않습니다");
            return;
        }

        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player == null) {
            roomBroadcastService.sendActionFailed(roomId, userId, "플레이어 정보를 찾을 수 없습니다");
            return;
        }

        if (!RoleStatus.VIDEO_ENGINEER.name().equals(player.getRole())) {
            roomBroadcastService.sendActionFailed(roomId, userId, "영상 엔지니어만 사용할 수 있습니다");
            return;
        }

        if (!player.isAlive()) {
             roomBroadcastService.sendActionFailed(roomId, userId, "사망한 플레이어는 능력을 사용할 수 없습니다");
             return;
        }

        RoomPlayer targetPlayer = redisRoomRepository.getPlayer(roomId, targetUserId);
        if (targetPlayer == null) {
             roomBroadcastService.sendActionFailed(roomId, userId, "대상 플레이어를 찾을 수 없습니다");
             return;
        }


       if (roomInfo.getPhase() == null || !RoomPhases.NIGHT.equals(roomInfo.getPhase())) {
           roomBroadcastService.sendActionFailed(roomId, userId, "CCTV는 밤에만 사용 가능합니다");
           return;
       }

       int currentTurn = roomInfo.getCurrentTurn();

       Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, currentTurn);
       if (actions != null && actions.values().stream()
                .anyMatch(a -> userId.equals(a.getUserId()) && RoleStatus.VIDEO_ENGINEER.name().equals(a.getRole()))) {
             roomBroadcastService.sendActionFailed(roomId, userId, "이미 CCTV를 사용했습니다");
             return;
       }

       RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.VIDEO_ENGINEER.name())
                .targetUserId(targetUserId)
                .build();
       redisRoomRepository.saveAction(roomId, currentTurn, action);

       boolean isAlien = RoleStatus.ALIEN.name().equals(targetPlayer.getRole());
       roomBroadcastService.sendVideoView(roomId, userId, VideoViewResponse.builder()
                       .type(MessageType.VIDEO_VIEW)
                       .isAlien(isAlien)
                       .build());
    }

    // 외계인 (Alien)
    public void handleAlien(String roomId, String userId, String targetUserId) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player == null || !player.isAlive()) return;

        if (!RoleStatus.ALIEN.name().equals(player.getRole())) return;
        
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null || roomInfo.getPhase() == null || !RoomPhases.NIGHT.equals(roomInfo.getPhase())) return;

        int currentTurn = roomInfo.getCurrentTurn();
        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, currentTurn);
        RoomAction prev = (actions == null) ? null : actions.get(userId);
        boolean confirmed = false;
        if (prev != null && prev.getTargetUserId() != null && prev.getTargetUserId().equals(targetUserId)) {
            confirmed = true; 
        }

        RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.ALIEN.name())
                .targetUserId(targetUserId)
                .build();
        redisRoomRepository.saveAction(roomId, currentTurn, action);

        AlienPickResponse response = AlienPickResponse.builder()
                .type(MessageType.ALIEN_PICK)
                .data(AlienPickResponse.AlienPickData.builder()
                        .userId(userId)
                        .targetUserId(targetUserId)
                        .confirmed(confirmed)
                        .build())
                .build();

        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        if (allPlayers == null) return;
        for (RoomPlayer p : allPlayers.values()) {
            if (RoleStatus.ALIEN.name().equals(p.getRole())) {
                roomBroadcastService.sendAlienPick(roomId, p.getUserId(), response);
            }
        }
    }
}
