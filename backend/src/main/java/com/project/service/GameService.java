package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.type.RoleStatus;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.MessageType;
import com.project.dto.game.GameRuleResponse;
import com.project.dto.game.GameStorageResponse;
import com.project.dto.game.GameStartResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameService {

    private final RedisRoomRepository redisRoomRepository;
    private final RoomBroadcastService roomBroadcastService;
    private final GamePhaseService gamePhaseService;

    // 게임 규칙 반환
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

    // 게임 리소스 반환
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
        Map<String, String> assignedRoles;
        // If test accounts 1..8 are present, assign fixed roles for testing
        List<String> testAccounts = Arrays.asList("1","2","3","4","5","6","7","8");
        if (players.keySet().containsAll(testAccounts)) {
            assignedRoles = assignFixedTestRoles(roomId, players);
        } else {
            assignedRoles = assignRoles(roomId, players);
        }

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
        
        Timer timer = new Timer(true);
        timer.schedule(new TimerTask() {
            @Override
            public void run() {
                try {
                    gamePhaseService.initializeGamePhase(roomId);
                } catch (Exception e) {
                    log.error("Failed to initialize game phase for room {}: {}", roomId, e.getMessage(), e);
                }
            }
        }, 8_000);

        log.info("Game start scheduled (delayed 10s) for room: {}", roomId);
    }

    public void stopGame(String roomId, String userId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) return;
        if (!roomInfo.getHostId().equals(userId)) return;

        roomInfo.setStatus(RoomStatus.WAITING);
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);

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
    /**
     * For testing: if test accounts (1..8) exist in the room, assign fixed roles:
     * 1,2 -> ALIEN
     * 3,4,5 -> HUMAN
     * 6 -> VIDEO_ENGINEER
     * 7 -> SYSTEM_ENGINEER
     * 8 -> PIRATE
     * Any remaining players (not part of 1..8) will receive roles from a generated pool.
     */
    private Map<String, String>     assignFixedTestRoles(String roomId, Map<String, RoomPlayer> players) {
        Map<String, String> assigned = new HashMap<>();

        Map<String, RoleStatus> fixed = new LinkedHashMap<>();
        fixed.put("1", RoleStatus.ALIEN);
        fixed.put("2", RoleStatus.ALIEN);
        fixed.put("3", RoleStatus.HUMAN);
        fixed.put("4", RoleStatus.HUMAN);
        fixed.put("5", RoleStatus.HUMAN);
        fixed.put("6", RoleStatus.VIDEO_ENGINEER);
        fixed.put("7", RoleStatus.SYSTEM_ENGINEER);
        fixed.put("8", RoleStatus.PIRATE);

        // Apply fixed assignments when the player exists in map
        for (Map.Entry<String, RoleStatus> e : fixed.entrySet()) {
            String uid = e.getKey();
            if (players.containsKey(uid)) {
                RoleStatus role = e.getValue();
                RoomPlayer p = players.get(uid);
                p.setRole(role.name());
                redisRoomRepository.addPlayer(roomId, p);
                assigned.put(uid, role.name());
            }
        }

        // Assign roles to any remaining players
        List<String> remaining = new ArrayList<>();
        for (String uid : players.keySet()) {
            if (!assigned.containsKey(uid)) remaining.add(uid);
        }

        if (!remaining.isEmpty()) {
            // Build a pool for the count of remaining players
            List<RoleStatus> pool = buildRolePool(remaining.size());
            Collections.shuffle(pool);
            for (int i = 0; i < remaining.size(); i++) {
                String uid = remaining.get(i);
                RoleStatus role = pool.get(i);
                RoomPlayer p = players.get(uid);
                p.setRole(role.name());
                redisRoomRepository.addPlayer(roomId, p);
                assigned.put(uid, role.name());
            }
        }

        return assigned;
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
}
