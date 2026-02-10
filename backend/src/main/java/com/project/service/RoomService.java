package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.DeathReason;
import com.project.domain.type.MessageType;
import com.project.domain.type.UserStatus; // Added
import com.project.domain.user.User;
import com.project.dto.game.PlayerDeathData;
import com.project.dto.room.*;
import com.project.dto.game.PlayerDeathResponse;

import java.util.*;
import java.util.stream.Collectors;

import com.project.repository.RedisRoomRepository;
import org.springframework.security.access.AccessDeniedException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoomService {

    private final RedisRoomRepository redisRoomRepository;
    private final LiveKitService liveKitService;
    private final RoomBroadcastService roomBroadcastService;
    private final GamePhaseService gamePhaseService;

    private static final int ROOM_CAPACITY_6 = 6;
    private static final int ROOM_CAPACITY_8 = 8;



    public RoomListResponse getRoomList(int page, int size) {
        List<RoomDto> allRooms = getAllRooms();
        // log.info("📜 방 목록 조회 - 총 {}개 방, page: {}, size: {}", allRooms.size(), page, size);
        return createPagedResponse(allRooms, page, size);
    }

    public RoomListResponse searchRooms(String keyword, int page, int size) {
        List<RoomDto> allRooms = getAllRooms();
        List<RoomDto> filtered = allRooms.stream()
                .filter(r -> r.getTitle().contains(keyword))
                .collect(Collectors.toList());
        return createPagedResponse(filtered, page, size);
    }

    private RoomListResponse createPagedResponse(List<RoomDto> rooms, int page, int size) {
        int start = (page - 1) * size;
        int end = Math.min(start + size, rooms.size());
        List<RoomDto> pagedContent = new ArrayList<>();

        if (start < rooms.size()) {
            pagedContent = rooms.subList(start, end);
        }

        return RoomListResponse.builder()
                .content(pagedContent)
                .totalPage((int) Math.ceil((double) rooms.size() / size))
                .totalElements(rooms.size())
                .build();
    }

    private List<RoomDto> getAllRooms() {
        java.util.Set<String> roomIds = redisRoomRepository.getAllRoomIds();
        // log.debug("🔍 Redis에서 방 ID 조회: {}", roomIds);
        return roomIds.stream().map(id -> {
            RoomInfo info = redisRoomRepository.getRoomInfo(id);
            if (info == null) {
                log.warn("⚠️ 방 정보가 null: {}", id);
                return null;
            }
            int currUsers = redisRoomRepository.getAllPlayers(id).size();
            log.debug("📌 방 정보 - ID: {}, 제목: {}, 현재인원: {}/{}", id, info.getTitle(), currUsers, info.getMaxUsers());
            return RoomDto.builder().roomId(id).title(info.getTitle()).isPrivate(info.getPassword() != null && !info.getPassword().isEmpty()).currUsers(currUsers).maxUsers(info.getMaxUsers()).status(info.getStatus() != null ? info.getStatus().name() : null).build();
        }).filter(Objects::nonNull).collect(Collectors.toList());
    }

    public RoomCheckTitleResponse checkTitle(String title) {
        return RoomCheckTitleResponse.builder().isDuplicate(redisRoomRepository.isTitleExists(title)).build();
    }

    public RoomCreateResponse createRoom(RoomCreateRequest request, User user) {
        // 1. 방 인원수 확인
        if (request.getMaxUsers() != ROOM_CAPACITY_6 && request.getMaxUsers() != ROOM_CAPACITY_8) {
            throw new IllegalArgumentException("방 인원은 " + ROOM_CAPACITY_6 + "명 또는 " + ROOM_CAPACITY_8 + "명만 가능합니다.");
        }
        // 2. 방 제목 중복 여부 확인
        if (redisRoomRepository.isTitleExists(request.getTitle())) {
            throw new IllegalArgumentException("방 제목이 이미 존재합니다.");
        }
        
        // 2.5. 시연용 제한: 오직 'preview'라는 제목만 허용
        if (!"preview".equals(request.getTitle())) {
            throw new IllegalArgumentException("시연용 서버입니다");
        }


        // 3. 방 고유 UUID 생성
        String roomId = UUID.randomUUID().toString();
        log.info("🆕 방 생성 시작 - roomId: {}, 제목: {}, 호스트 ID: {}", roomId, request.getTitle(), user.getId());
        RoomInfo roomInfo = RoomInfo.builder()
                .hostId(String.valueOf(user.getId()))
                .title(request.getTitle())
                .password(Boolean.TRUE.equals(request.getIsPrivate()) ? request.getPin() : null)
                .maxUsers(request.getMaxUsers())
                .status(RoomStatus.WAITING)
                .phase(RoomPhases.DAY).currentTurn(1).build();
        // 4. redis 저장
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        log.info("✅ 방 정보 Redis 저장 완료 - roomId: {}", roomId);

        // 5. 방 제목 저장
        redisRoomRepository.addTitle(request.getTitle());
        log.info("✅ 방 제목 등록 완료");

        // 6. 방 생성자를 즉시 플레이어로 등록
        RoomPlayer hostPlayer = RoomPlayer.builder()
                .userId(String.valueOf(user.getId()))
                .nickname(user.getNickname())
                .profileImg(user.getProfileImgId())
                .role("NONE")
                .isAlive(true)
                .status(UserStatus.ONLINE)
                .socketSessionId(null)
                .joinedAt(System.currentTimeMillis())
                .build();
        redisRoomRepository.addPlayer(roomId, hostPlayer);
        log.info("✅ 방 호스트 플레이어 등록 완료");

        return RoomCreateResponse.builder().roomId(roomId).title(request.getTitle()).build();
    }

    public RoomCreateResponse updateRoom(RoomUpdateRequest request, User user) {
        // user id를 기준으로 해당 방을 찾음. 
        String roomId = null;
        RoomInfo targetRoom = null;
        for (String id : redisRoomRepository.getAllRoomIds()) {
            RoomInfo info = redisRoomRepository.getRoomInfo(id);
            if (info != null && info.getHostId().equals(String.valueOf(user.getId()))) {
                roomId = id; targetRoom = info; break;
            }
        }

        // 해당 방 정보를 찾음
        if (targetRoom == null) throw new IllegalArgumentException("해당 방 정보가 redis에 존재하지 않습니다.");
        if (request.getTitle() != null && !request.getTitle().equals(targetRoom.getTitle())) {
            if (redisRoomRepository.isTitleExists(request.getTitle())) throw new IllegalArgumentException("방 제목이 이미 존재합니다.");
            redisRoomRepository.removeTitle(targetRoom.getTitle());
            targetRoom.setTitle(request.getTitle());
            redisRoomRepository.addTitle(request.getTitle());
        }
        if (request.getMaxUsers() > 0) {
            if (request.getMaxUsers() != ROOM_CAPACITY_6 && request.getMaxUsers() != ROOM_CAPACITY_8) {
                throw new IllegalArgumentException("방 인원은 " + ROOM_CAPACITY_6 + "명 또는 " + ROOM_CAPACITY_8 + "명만 가능합니다.");
            }
        int currentMax = targetRoom.getMaxUsers();
        int newMax = request.getMaxUsers();
        Map<String, RoomPlayer> currentPlayersMap = redisRoomRepository.getAllPlayers(roomId);
        int currentUsers = currentPlayersMap == null ? 0 : currentPlayersMap.size();

        // 현재 6명인 방을 8명으로 늘리는 경우: 허용하고 상태를 WAITING으로 변경
        if (currentMax == ROOM_CAPACITY_6 && newMax == ROOM_CAPACITY_8) {
            targetRoom.setMaxUsers(newMax);
            targetRoom.setStatus(RoomStatus.WAITING);
        }
        // 현재 실제 참가자 수가 요청한 인원보다 많은 경우: 허용하지 않음
        else if (currentUsers > newMax) {
            throw new IllegalArgumentException("참가자 수를 줄일 수 없습니다. (현재 " + currentUsers + "명이며 " + newMax + "명으로 축소 불가)");
        } else {
            // 그 외에는 단순 적용
            targetRoom.setMaxUsers(newMax);
        }
        }
        if (request.getIsPrivate() != null) {
            if (request.getIsPrivate()) targetRoom.setPassword(request.getPin());
            else targetRoom.setPassword(null);
        }
        redisRoomRepository.saveRoomInfo(roomId, targetRoom);
        
        // 방 설정 변경사항 브로드캐스트 (제목, 인원수 등 업데이트 된 정보 전송)
        roomBroadcastService.updateGameStatus(roomId);
        
        return RoomCreateResponse.builder().roomId(roomId).title(targetRoom.getTitle()).build();
    }

    public RoomCheckJoinResponse checkJoin(String roomId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) return RoomCheckJoinResponse.builder().canJoin(false).build();
        int curr = redisRoomRepository.getAllPlayers(roomId).size(); // Note: getAllPlayers is correct
        return RoomCheckJoinResponse.builder().canJoin(curr < info.getMaxUsers() && RoomStatus.WAITING.equals(info.getStatus())).build();
    }

    public RoomDetailResponse getRoomInfo(String roomId, User user) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) throw new IllegalArgumentException("해당 방 정보가 redis에 존재하지 않습니다.");

        // 요청한 userId가 해당 방의 참가자인지 확인
        if (String.valueOf(user.getId()) == null || redisRoomRepository.getPlayer(roomId, String.valueOf(user.getId())) == null) {
            throw new AccessDeniedException("해당 방의 참가자가 아니어서 정보를 조회할 수 없습니다.");
        }

        return RoomDetailResponse.builder()
                .title(info.getTitle())
                .maxUsers(info.getMaxUsers())
                .isPrivate(info.getPassword() != null && !info.getPassword().isEmpty())
                .pin(info.getPassword() == null ? "" : info.getPassword())
                .build();
    }

    public RoomJoinResponse joinRoom(String roomId, RoomJoinRequest request, User user) {

        // 1. 방 정보 조회 (Redis)
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

        if (roomInfo == null) {
             return RoomJoinResponse.builder().message("해당 방은 존재하지 않습니다.").build();
        }
        
        // 2. 비밀번호 확인
        if (roomInfo.getPassword() != null && !roomInfo.getPassword().isEmpty()) {
            if (request.getPassword() == null || !roomInfo.getPassword().equals(request.getPassword())) {
                return RoomJoinResponse.builder().message("비밀번호가 일치하지 않습니다.").build();
            }
        }

        // 3. 참여 인원 확인
        if (redisRoomRepository.getPlayer(roomId, String.valueOf(user.getId())) == null) {
            int currentCount = redisRoomRepository.getAllPlayers(roomId).size();
            if (currentCount >= roomInfo.getMaxUsers()) {
                return RoomJoinResponse.builder().message("이미 참여 인원이 가득 찼습니다.").build();
            }
        }

        // 4. 플레이어 정보 Redis 저장
        boolean isHost = roomInfo.getHostId().equals(String.valueOf(user.getId()));
        RoomPlayer player = RoomPlayer.builder()
                .userId(String.valueOf(user.getId()))
                .nickname(user.getNickname())
                .profileImg(user.getProfileImgId())
                .role("NONE")
                .isAlive(true)
                .status(UserStatus.ONLINE)
                .socketSessionId(null) // 소켓 연결 전이므로 null
                .joinedAt(System.currentTimeMillis())
                .isReady(isHost) // 호스트는 true, 다른 플레이어는 false
                .build();

        redisRoomRepository.addPlayer(roomId, player);

        // 정원 초과 시 상태 변경 (WAITING -> FULL)
        int updatedCount = redisRoomRepository.getAllPlayers(roomId).size();
        if (RoomStatus.WAITING.equals(roomInfo.getStatus()) && updatedCount >= roomInfo.getMaxUsers()) {
            roomInfo.setStatus(RoomStatus.FULL);
            redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        }

        // 5. LiveKit 토큰 발급
        String token = liveKitService.createToken(roomId, String.valueOf(user.getId()), user.getNickname(), null);

        return RoomJoinResponse.builder()
                .message("참가 성공")
                .roomId(roomId)
                .liveKitUrl(liveKitService.getLiveKitUrlFront())
                .token(token)
                .isHost(isHost)
                .build();
    }

    public void leaveRoom(String roomId, String userId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) return;
        
        // ⚠️ 중복 처리 방지: 플레이어가 이미 제거된 경우 종료
        RoomPlayer existingPlayer = redisRoomRepository.getPlayer(roomId, userId);
        if (existingPlayer == null) {
            log.info("🔄 플레이어 이미 제거됨 - roomId: {}, userId: {} (중복 처리 방지)", roomId, userId);
            return;
        }
        
        redisRoomRepository.removePlayer(roomId, userId);

        Map<String, RoomPlayer> remainingPlayers = redisRoomRepository.getAllPlayers(roomId);

        // 남아 있는 인원이 없으면 해당 방 삭제
        if (remainingPlayers.isEmpty()) {
            redisRoomRepository.deleteRoomInfo(roomId);
            redisRoomRepository.removeTitle(info.getTitle());
        } else {
            // 나간 사람이 방장이면 방장 위임
            if (info.getHostId().equals(userId)) {
                // joinedAt 기준으로 가장 먼저 들어온 사람을 새 방장으로 선정
                String newHostId = remainingPlayers.values().stream()
                    .min(Comparator.comparingLong(RoomPlayer::getJoinedAt))
                    .map(RoomPlayer::getUserId)
                    .orElse(remainingPlayers.keySet().iterator().next());
                
                info.setHostId(newHostId);
                log.info("👑 방장 위임 - roomId: {}, 이전 방장: {}, 새 방장: {}", roomId, userId, newHostId);
                
                // 새 방장은 즉시 준비 완료 처리
                RoomPlayer newHost = redisRoomRepository.getPlayer(roomId, newHostId);
                if (newHost != null) {
                    newHost.setReady(true);
                    redisRoomRepository.addPlayer(roomId, newHost);
                    log.info("✅ 새 방장 준비 상태 설정 - roomId: {}, newHostId: {}, isReady: {}", roomId, newHostId, newHost.isReady());
                }
                
                // 방장 변경 브로드캐스트
                roomBroadcastService.notifyHostChanged(roomId, newHostId);
                // 준비 상태 변경 반영을 위해 GAME_STATUS 브로드캐스트
                roomBroadcastService.broadcastGameStatusOnConnect(roomId);
            }

            // FULL 상태였다면 다시 WAITING으로 변경
            if (RoomStatus.FULL.equals(info.getStatus())) {
                info.setStatus(RoomStatus.WAITING);
            }
            // 변경된 정보 저장
            redisRoomRepository.saveRoomInfo(roomId, info);
        }
        // 방 유저에게 알리기
        roomBroadcastService.notifyUserLeft(roomId, userId);
    }

    public void syncPlayerSession(String roomId, String userId, String sessionId) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player != null) {
            player.setSocketSessionId(sessionId);
            player.setStatus(UserStatus.ONLINE);
            redisRoomRepository.addPlayer(roomId, player);
            redisRoomRepository.saveSocketSession(sessionId, roomId, userId);
            log.info("Synced player session - roomId: {}, userId: {}, sessionId: {}", roomId, userId, sessionId);
        } else {
            log.warn("Cannot sync session: Player not found in room. roomId: {}, userId: {}", roomId, userId);
        }
    }

    /**
     * 사용자가 웹소켓 구독을 완료했을 때 호출 (방 입장 처리)
     */
    public void handleUserEnter(String roomId, String userId, String sessionId) {
        // 1. 세션 동기화 (Redis 상태 업데이트)
        syncPlayerSession(roomId, userId, sessionId);

        // 2. 입장 알림 및 방 상태 전송 (본인 포함 모든 구독자에게 전송됨)
        // 구독 직후이므로 본인도 이 메시지를 수신 가능
        roomBroadcastService.notifyUserJoined(roomId, userId);
    }

    public void handleLeaveRoomWS(String roomId, String userId) {
        leaveRoom(roomId, userId);
        // Additional websocket specific cleanup if any?
    }

    public void handleReady(String roomId, String userId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) return;
        
        if (roomInfo.getHostId().equals(userId)) return; // Host cannot toggle ready

        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player == null) return;
        
        player.setReady(!player.isReady());
        redisRoomRepository.addPlayer(roomId, player);
        roomBroadcastService.updateGameStatus(roomId);
    }

    public void cleanUpDisconnectedSession(String sessionId) {
        SocketSessionInfo sessionInfo = redisRoomRepository.getSocketSession(sessionId);
        if (sessionInfo != null) {
            String roomId = sessionInfo.getRoomId();
            String userId = sessionInfo.getUserId();

            log.info("Auto-leaving room due to disconnect - userId: {}, roomId: {}", userId, roomId);

            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

            // 게임 중(INGAME)인 경우 즉시 사망 처리: 플레이어 레코드는 유지하되 isAlive=false로 설정하고 PlayerDeath 브로드캐스트
            if (roomInfo != null && RoomStatus.INGAME.equals(roomInfo.getStatus())) {
                RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
                if (player != null && player.isAlive()) {
                    player.setAlive(false);
                    player.setStatus(com.project.domain.type.UserStatus.OFFLINE);
                    redisRoomRepository.addPlayer(roomId, player);

                    PlayerDeathData deathData = PlayerDeathData.builder()
                            .userId(userId)
                            .reason(DeathReason.DISCONNECTED)
                            .scenario("DISCONNECT")
                            .build();

                    PlayerDeathResponse deathResp = PlayerDeathResponse.builder()
                            .type(MessageType.PLAYER_DEATH)
                            .data(deathData)
                            .build();

                    roomBroadcastService.broadcastPlayerDeath(roomId, deathResp);
                    roomBroadcastService.updateGameStatus(roomId);
                    // 사망 처리 이후 승리 조건 검사 및 게임 종료 처리
                    boolean ended = gamePhaseService.checkAndProcessWinCondition(roomId);
                    if (ended) {
                        log.info("게임 종료 조건 충족 - roomId: {}", roomId);
                    }
                    log.info("사용자 연결 끊김으로 즉시 사망 처리 - roomId: {}, userId: {}", roomId, userId);
                }
            } else {
                // 게임 중이 아니면 기존 leaveRoom 로직(레코드 삭제 등)
                leaveRoom(roomId, userId);
            }

            redisRoomRepository.deleteSocketSession(sessionId);
        }
    }
}
