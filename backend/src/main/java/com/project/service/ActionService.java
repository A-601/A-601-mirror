package com.project.service;

import com.project.domain.redis.RoomAction;
import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.MessageType; // Added
import com.project.domain.type.DeathReason; // Added
import com.project.dto.game.PirateShootDto;
import com.project.dto.socket.AlienPickResponse;
import com.project.dto.socket.PlayerDeathResponse;
import com.project.dto.socket.VideoViewResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ActionService {

    private final RedisRoomRepository redisRoomRepository;
    private final RoomBroadcastService roomBroadcastService;
    private final GamePhaseService gamePhaseService;
    private final GameService gameService; // Add dependency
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

        GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
        if (phaseState == null || !RoomPhases.DAY.equals(phaseState.phase)) {
            roomBroadcastService.sendActionFailed(roomId, userId, "총은 낮에만 사용 가능합니다");
            return;
        }

        if (player.isHasUsedSkill()) {
             roomBroadcastService.sendActionFailed(roomId, userId, "이미 능력을 사용했습니다");
             return;
        }

        RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.PIRATE.name())
                .targetUserId(targetUserId)
                .build();
        redisRoomRepository.saveAction(roomId, phaseState.turn, action);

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
        PlayerDeathResponse.PlayerDeathData deathData = PlayerDeathResponse.PlayerDeathData.builder()
                .userId(targetUserId)
                .reason(DeathReason.PIRATEKILL)
                .scenario("밀항자의 총에 의해 사망하였습니다.")
                .build();

        roomBroadcastService.broadcastPlayerDeath(roomId, PlayerDeathResponse.builder()
                .type(MessageType.PLAYER_DEATH)
                .data(deathData)
                .build());
        
        // 1. Check Win Condition
        if (gameService.checkAndProcessWinCondition(roomId)) {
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

        GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
        if (phaseState == null || !RoomPhases.NIGHT.equals(phaseState.phase)) {
            roomBroadcastService.sendActionFailed(roomId, userId, "방어 능력은 밤에만 사용 가능합니다");
            return;
        }

        @SuppressWarnings("unchecked")
        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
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
        redisRoomRepository.saveAction(roomId, phaseState.turn, action);
        
        // Notify success (Optional)
        // roomBroadcastService.sendPrivateMessage(...)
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

        GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
        if (phaseState == null || !RoomPhases.NIGHT.equals(phaseState.phase)) {
             roomBroadcastService.sendActionFailed(roomId, userId, "CCTV는 밤에만 사용 가능합니다");
             return;
        }

        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, phaseState.turn);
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
        redisRoomRepository.saveAction(roomId, phaseState.turn, action);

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
        
        GamePhaseService.GamePhaseState phaseState = gamePhaseService.getPhaseState(roomId);
        if (phaseState == null || !RoomPhases.NIGHT.equals(phaseState.phase)) return;

        // Save Action
        RoomAction action = RoomAction.builder()
                .userId(userId)
                .role(RoleStatus.ALIEN.name())
                .targetUserId(targetUserId)
                .build();
        redisRoomRepository.saveAction(roomId, phaseState.turn, action);

        // Notify All Aliens
        AlienPickResponse response = AlienPickResponse.builder()
                .type(MessageType.ALIEN_PICK)
                .data(AlienPickResponse.AlienPickData.builder()
                        .userId(userId)
                        .targetUserId(targetUserId)
                        .confirmed(true)
                        .build())
                .build();

        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        for (RoomPlayer p : allPlayers.values()) {
            if (RoleStatus.ALIEN.name().equals(p.getRole())) {
                // 각 Alien의 개인 채널로 전송 (userId 기반)
                roomBroadcastService.sendAlienPick(roomId, p.getUserId(), response);
            }
        }
    }

    /**
     * 밤 페이즈 종료 후 결과 처리
     * - 외계인 투표 집계 -> 타겟 선정
     * - 엔지니어 방어 확인
     * - 결과 적용 (사망/생존)
     */
    public void processNightResults(String roomId, int turn) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) return;

        Map<String, RoomAction> actions = redisRoomRepository.getActions(roomId, turn);
        if (actions == null) actions = new HashMap<>();

        // 1. 외계인 타겟 선정 (다수결)
        Map<String, Long> alienVotes = actions.values().stream()
                .filter(a -> RoleStatus.ALIEN.name().equals(a.getRole()))
                .filter(a -> a.getTargetUserId() != null)
                .collect(Collectors.groupingBy(RoomAction::getTargetUserId, Collectors.counting()));
        
        String alienTargetId = null;
        if (!alienVotes.isEmpty()) {
            alienTargetId = alienVotes.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .get().getKey();
        }

        // 2. 시스템 엔지니어 방어 타겟 확인
        String shieldTargetId = actions.values().stream()
                .filter(a -> RoleStatus.SYSTEM_ENGINEER.name().equals(a.getRole()))
                .map(RoomAction::getTargetUserId)
                .findFirst()
                .orElse(null);

        // 3. 결과 판정
        String victimId = null;
        String scenario = "평화로운 밤이 지나갔습니다.";
        
        if (alienTargetId != null) {
            if (alienTargetId.equals(shieldTargetId)) {
                scenario = "외계인의 습격이 있었으나, 누군가의 도움으로 생존했습니다.";
                log.info("Shield success in room {} for user {}", roomId, alienTargetId);
            } else {
                victimId = alienTargetId;
                scenario = "지난 밤, 외계인에게 습격당해 사망자가 발생했습니다.";
            }
        }

        // 4. 사망 처리 및 브로드캐스트
        if (victimId != null) {
            RoomPlayer victim = redisRoomRepository.getPlayer(roomId, victimId);
            if (victim != null && victim.isAlive()) {
                victim.setAlive(false);
                redisRoomRepository.addPlayer(roomId, victim); // 상태 저장

                // Block LiveKit pub/sub for the victim
                try {
                    boolean ok = liveKitService.blockParticipantPubSub(roomId, victim.getNickname(), false, true);
                    log.info("LiveKit block for night-victim {} in room {} => {}", victimId, roomId, ok);
                } catch (Exception e) {
                    log.error("Error blocking LiveKit participant for night victim {}", victimId, e);
                }

                PlayerDeathResponse.PlayerDeathData deathData = 
                    PlayerDeathResponse.PlayerDeathData.builder()
                        .userId(victimId)
                        .reason(DeathReason.ALIENKILL)
                        .scenario(scenario)
                        .build();

                roomBroadcastService.broadcastPlayerDeath(roomId, 
                    PlayerDeathResponse.builder()
                        .type(MessageType.PLAYER_DEATH)
                        .data(deathData)
                        .build());
                
                 // 승리 조건 체크
                gameService.checkAndProcessWinCondition(roomId);
            }
        } else {
             // 아무도 죽지 않았을 때도 알림 전송 (userId = null)
             PlayerDeathResponse.PlayerDeathData deathData = 
                 PlayerDeathResponse.PlayerDeathData.builder()
                     .userId(null)
                     .reason(null)
                     .scenario(scenario)
                     .build();

             roomBroadcastService.broadcastPlayerDeath(roomId, 
                 PlayerDeathResponse.builder()
                     .type(MessageType.PLAYER_DEATH)
                     .data(deathData)
                     .build());
        }
    }
}
