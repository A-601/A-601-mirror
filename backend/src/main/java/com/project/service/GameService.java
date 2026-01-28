package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.MessageType;
import com.project.dto.game.GameRuleResponse;
import com.project.dto.game.GameStorageResponse;
import com.project.dto.socket.GameStartResponse;
import com.project.dto.socket.GameOverResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameService {

    private final RedisRoomRepository redisRoomRepository;
    private final RoomBroadcastService roomBroadcastService;
    private final GamePhaseService gamePhaseService;
    private final LiveKitService liveKitService; // Add dependency
    
    /**
     * 게임 규칙 및 설명 목록을 반환합니다.
     *
         * <p>반환되는 {@link GameRuleResponse}는 UI에 표시할 수 있는
         * {@code RuleContent} 객체들의 리스트를 포함합니다.
         *
         * @return 게임 규칙 및 설명을 포함한 {@link GameRuleResponse}
         */
        public GameRuleResponse getRules() {
        List<GameRuleResponse.RuleContent> rules = Arrays.asList(
                new GameRuleResponse.RuleContent("게임 소개", "이 게임은 외계인을 찾아서 죽이는 게임"),
                new GameRuleResponse.RuleContent("게임 규칙", "규칙은 AI 판사를 통해 처형을 함"),
                new GameRuleResponse.RuleContent("직업 설명", "직업은 연구자")
        );
        return GameRuleResponse.builder()
                .rules(rules)
                .build();
    }
        /**
         * 게임에서 사용하는 정적 리소스의 URL 목록을 반환합니다.
         *
         * <p>{@link GameStorageResponse}에는 메인 콘텐츠 URL과 추가 자원들의 CDN URL 리스트가 포함됩니다.
         * 클라이언트는 이 정보를 이용해 리소스 프리페치(prefetch) 또는 렌더링을 수행할 수 있습니다.
         *
         * @return 정적 리소스 URL 정보를 담은 {@link GameStorageResponse}
         */
        public GameStorageResponse getStorage() {
        List<String> urls = Arrays.asList(
                "https://cdn.example.com/asset1",
                "https://cdn.example.com/asset2"
        );
        return GameStorageResponse.builder()
                .urls(urls)
                .url("https://cdn.example.com/main_content")
                .build();
    }
    
    public void startGame(String roomId, String userId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            log.error("Room not found: {}", roomId);
            return; 
        }
        
        if (!roomInfo.getHostId().equals(userId)) {
            log.warn("Start game failed: User {} is not host of room {}", userId, roomId);
            return;
            // Optionally send error message
        }

        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        // Validate players ready (simplified from WebSocketController)
        long notReadyCount = players.values().stream()
                .filter(p -> !p.getUserId().equals(roomInfo.getHostId()))
                .filter(p -> !p.isReady())
                .count();
        
        if (notReadyCount > 0) {
            log.warn("Not all players ready: {} in room {}", notReadyCount, roomId);
             return;
        }

        // Check if room is full
        if (players.size() < roomInfo.getMaxUsers()) {
             log.warn("Room not full: {}/{} users in room {}", players.size(), roomInfo.getMaxUsers(), roomId);
             RoomPlayer host = players.get(userId);
             if (host != null) {
                 roomBroadcastService.sendActionFailed(roomId, host.getUserId(), "인원이 부족하여 게임을 시작할 수 없습니다. (" + players.size() + "/" + roomInfo.getMaxUsers() + ")");
             }
             return;
        }

        roomInfo.setStatus(RoomStatus.INGAME);
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        
        // Assign Roles
        Map<String, String> assignedRoles = assignRoles(roomId, players);
        Map<String, String> alienPartners = resolveAlienPartners(assignedRoles);
        
        // Broadcast
        for (Map.Entry<String, String> entry : assignedRoles.entrySet()) {
            String uid = entry.getKey();
            String role = entry.getValue();
            String another = alienPartners.getOrDefault(uid, "");

            GameStartResponse response = GameStartResponse.builder()
                    .type(MessageType.GAME_START)
                    .data(GameStartResponse.GameStartData.builder()
                            .role(role)
                            .another(another)
                            .build())
                    .build();

            RoomPlayer p = players.get(uid);
            if (p != null) {
                 roomBroadcastService.sendGameStart(roomId, p.getUserId(), response);
            }
        }
        
        gamePhaseService.initializeGamePhase(roomId);
        
        log.info("Game started for room: {}", roomId);
    }

    public void stopGame(String roomId, String userId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) return;
        if (!roomInfo.getHostId().equals(userId)) return;

        roomInfo.setStatus(RoomStatus.WAITING);
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        
        // Logic to notify game end... logic from WebSocketController
        // roomBroadcastService.broadcastGameEnd(...)
        gamePhaseService.endGamePhase(roomId);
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
        int alienCount = playerCount >= 8 ? 2 : 1;
        for (int i = 0; i < alienCount; i++) roles.add(RoleStatus.ALIEN);

        roles.add(RoleStatus.SYSTEM_ENGINEER);
        roles.add(RoleStatus.VIDEO_ENGINEER);
        
        // 8명일 때만 밀항자 추가
        if (playerCount >= 8) {
            roles.add(RoleStatus.PIRATE);
        }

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

    /**
     * 승리 조건을 검사하고 게임을 종료 처리합니다.
     * @return 게임이 종료되었으면 true, 아니면 false
     */
    public boolean checkAndProcessWinCondition(String roomId) {
        Map<String, RoomPlayer> players = redisRoomRepository.getAllPlayers(roomId);
        if (players == null || players.isEmpty()) return false;

        long alienCount = players.values().stream()
                .filter(p -> p.isAlive() && RoleStatus.ALIEN.name().equals(p.getRole()))
                .count();
        long humanCount = players.values().stream()
                .filter(p -> p.isAlive() && !RoleStatus.ALIEN.name().equals(p.getRole()))
                .count();

        boolean gameOver = false;
        String winner = "";

        // 1. 인간 진영 승리: 모든 외계인 사망
        if (alienCount == 0) {
            gameOver = true;
            winner = "HUMAN";
        }
        // 2. 외계인 진영 승리: 외계인 수 >= 인간 수
        else if (alienCount >= humanCount) {
            gameOver = true;
            winner = "ALIEN";
        }

        if (gameOver) {
             RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
             if (roomInfo != null) {
                 roomInfo.setStatus(RoomStatus.WAITING); // FINISHED -> WAITING으로 변경
                 redisRoomRepository.saveRoomInfo(roomId, roomInfo);
             }

             // 1. Convert RoomPlayer -> GameOverData.GameOverUserDto
             List<GameOverResponse.GameOverUserDto> resultUserList = players.values().stream()
                 .map(p -> GameOverResponse.GameOverUserDto.builder()
                     .userId(p.getUserId())
                     .nickName(p.getNickname())
                     .role(p.getRole()) // 실제 배정되었던 역할(Alien, Human...)
                     .build())
                 .collect(Collectors.toList());

             // 2. Broadcast Game Over (게임 종료 메시지 전송)
             GameOverResponse response = GameOverResponse.builder()
                     .type(MessageType.GAME_OVER)
                     .data(GameOverResponse.GameOverData.builder()
                             .winnerTeam(winner)
                             .userList(resultUserList) // Populate with actual user list
                             .build())
                     .build();
             
             // RoomBroadcastService에 broadcastGameOver 추가됨
             roomBroadcastService.broadcastGameOver(roomId, response);
             
             // 2. 타이머 종료
             gamePhaseService.endGamePhase(roomId); 

             // 3. 모든 유저 Ready 상태 해제 및 LiveKit 권한 복구(Unmute)
             for (RoomPlayer p : players.values()) {
                 p.setReady(false);
                 p.setAlive(true); // 다음 게임을 위해 생존 상태 초기화
                 p.setRole(null); // 역할 초기화
                 p.setHasUsedSkill(false); // 스킬 사용 초기화
                 redisRoomRepository.addPlayer(roomId, p);
             }

             // 4. Restore LiveKit permissions for all participants (publish/subscribe enabled)
             for (RoomPlayer p : players.values()) {
                 try {
                     boolean ok = liveKitService.blockParticipantPubSub(roomId, p.getNickname(), true, true);
                     log.info("Restored LiveKit perms for {} in room {} -> pub:true, sub:true result:{}", p.getUserId(), roomId, ok);
                 } catch (Exception e) {
                     log.error("Failed to restore LiveKit perms for player {} in room {}", p.getUserId(), roomId, e);
                 }
             }

             // 5. Update Game Status (방 준비 상태 갱신 전송)
             roomBroadcastService.updateGameStatus(roomId, RoomStatus.WAITING.name());
             
             return true;
        }

        return false;
    }
}
