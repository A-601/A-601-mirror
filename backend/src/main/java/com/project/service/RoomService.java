package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import com.project.domain.type.RoomPhases;
import com.project.domain.type.RoomStatus;
import com.project.domain.type.UserStatus; // Added
import com.project.domain.type.MessageType; // Added
import com.project.domain.user.User;
import com.project.dto.room.*;
import com.project.dto.socket.RoomIdRequest;
import com.project.dto.socket.GameStatusResponse;
import com.project.dto.socket.IsHostResponse;

import java.util.*;
import java.util.stream.Collectors;

import com.project.repository.RedisRoomRepository;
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

    private static final int ROOM_CAPACITY_6 = 6;
    private static final int ROOM_CAPACITY_8 = 8;



    public RoomListResponse getRoomList(int page, int size) {
        List<RoomDto> allRooms = getAllRooms();
        log.info("📜 방 목록 조회 - 총 {}개 방, page: {}, size: {}", allRooms.size(), page, size);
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
        log.debug("🔍 Redis에서 방 ID 조회: {}", roomIds);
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
        if (request.getMaxUsers() != ROOM_CAPACITY_6 && request.getMaxUsers() != ROOM_CAPACITY_8) {
            throw new IllegalArgumentException("방 인원은 " + ROOM_CAPACITY_6 + "명 또는 " + ROOM_CAPACITY_8 + "명만 가능합니다.");
        }
        if (redisRoomRepository.isTitleExists(request.getTitle())) {
            throw new IllegalArgumentException("방 제목이 이미 존재합니다.");
        }
        String roomId = UUID.randomUUID().toString();
        log.info("🆕 방 생성 시작 - roomId: {}, 제목: {}, 호스트 ID: {}", roomId, request.getTitle(), user.getId());
        RoomInfo roomInfo = RoomInfo.builder().hostId(String.valueOf(user.getId())).title(request.getTitle()).password(Boolean.TRUE.equals(request.getIsPrivate()) ? request.getPin() : null).maxUsers(request.getMaxUsers()).status(RoomStatus.WAITING).phase(RoomPhases.DAY).currentTurn(1).build();
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        log.info("✅ 방 정보 Redis 저장 완료 - roomId: {}", roomId);
        
        redisRoomRepository.addTitle(request.getTitle());
        log.info("✅ 방 제목 등록 완료");

        // [추가] 방 생성자를 즉시 플레이어로 등록
        RoomPlayer hostPlayer = RoomPlayer.builder()
                .userId(String.valueOf(user.getId()))
                .nickname(user.getNickname())
                .profileImg(String.valueOf(user.getProfileImgId()))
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
         String roomId = null;
         RoomInfo targetRoom = null;
         for (String id : redisRoomRepository.getAllRoomIds()) {
             RoomInfo info = redisRoomRepository.getRoomInfo(id);
             if (info != null && info.getHostId().equals(String.valueOf(user.getId()))) {
                 roomId = id; targetRoom = info; break;
             }
         }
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
             targetRoom.setMaxUsers(request.getMaxUsers());
         }
         if (request.getIsPrivate() != null) {
             if (request.getIsPrivate()) targetRoom.setPassword(request.getPin());
             else targetRoom.setPassword(null);
         }
         redisRoomRepository.saveRoomInfo(roomId, targetRoom);
         
         // 방 설정 변경사항 브로드캐스트 (제목, 인원수 등 업데이트 된 정보 전송)
         roomBroadcastService.updateGameStatus(roomId, "ROOM_UPDATE");
         
         return RoomCreateResponse.builder().roomId(roomId).title(targetRoom.getTitle()).build();
    }

    public RoomCheckJoinResponse checkJoin(String roomId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) return RoomCheckJoinResponse.builder().canJoin(false).build();
        int curr = redisRoomRepository.getAllPlayers(roomId).size(); // Note: getAllPlayers is correct
        return RoomCheckJoinResponse.builder().canJoin(curr < info.getMaxUsers() && RoomStatus.WAITING.equals(info.getStatus())).build();
    }

    public RoomDetailResponse getRoomInfo(String roomId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) throw new IllegalArgumentException("해당 방 정보가 redis에 존재하지 않습니다.");
        return RoomDetailResponse.builder().title(info.getTitle()).maxUsers(info.getMaxUsers()).isPrivate(info.getPassword() != null && !info.getPassword().isEmpty()).pin(info.getPassword() == null ? "" : info.getPassword()).build();
    }

    public RoomJoinResponse joinRoom(String roomId, RoomJoinRequest request, User user) {

        // 1. 방 정보 조회 (Redis)
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);

        if (roomInfo == null) {
             return RoomJoinResponse.builder().message("해당 방은 존재하지 않습니다.").build();
        }

        if (roomInfo.getPassword() != null && !roomInfo.getPassword().isEmpty()) {
            if (request.getPassword() == null || !roomInfo.getPassword().equals(request.getPassword())) {
                return RoomJoinResponse.builder().message("비밀번호가 일치하지 않습니다.").build();
            }
        }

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
                .profileImg(String.valueOf(user.getProfileImgId())) // TODO: ID -> URL 변환 로직 필요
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
                .liveKitUrl(liveKitService.getLiveKitUrl())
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
        if (remainingPlayers.isEmpty()) {
            redisRoomRepository.deleteRoomInfo(roomId);
            redisRoomRepository.removeTitle(info.getTitle());
        } else {
            // 방장 위임
            if (info.getHostId().equals(userId)) {
                // joinedAt 기준으로 가장 먼저 들어온 사람을 새 방장으로 선정
                String newHostId = remainingPlayers.values().stream()
                    .min((p1, p2) -> Long.compare(p1.getJoinedAt(), p2.getJoinedAt()))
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


    public void handleStatusRequest(String roomId, RoomIdRequest request, String accessToken, String userId) {
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);

        if (player != null && accessToken != null && !accessToken.isEmpty()) {
             player.setAccessToken(accessToken);
             redisRoomRepository.addPlayer(roomId, player);
        } else if (player != null && (accessToken == null || accessToken.isEmpty())) {
             accessToken = player.getAccessToken(); // fallback
        }

        // 1. GAME_STATUS Broadcast (Subscribed to /topic/room/{roomId})
        GameStatusResponse gameStatusResponse = buildGameStatusResponse(roomId);
        roomBroadcastService.broadcastGameStatus(roomId, gameStatusResponse);

        // 2. IS_HOST Personal (Subscribed to /topic/room/{roomId}/{accessToken})
        if (accessToken != null && !accessToken.isEmpty()) {
            RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
            boolean isHost = roomInfo != null && roomInfo.getHostId().equals(userId);
            
            IsHostResponse isHostResponse = IsHostResponse.builder()
                    .type(MessageType.GAME_STATUS) // Spec says type is GAME_STATUS
                    .isHost(isHost)
                    .build();
            roomBroadcastService.sendIsHost(roomId, accessToken, isHostResponse);
        }
    }

    private GameStatusResponse buildGameStatusResponse(String roomId) {
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        Map<String, RoomPlayer> allPlayers = redisRoomRepository.getAllPlayers(roomId);
        
        List<GameStatusResponse.RoomUserDto> userList = new ArrayList<>();
        if (allPlayers != null) {
            for (RoomPlayer p : allPlayers.values()) {
                userList.add(GameStatusResponse.RoomUserDto.builder()
                        .userId(p.getUserId())
                        .nickName(p.getNickname())
                        .isReady(p.isReady())
                        .status(p.getStatus())
                        .build());
            }
        }

        return GameStatusResponse.builder()
                .type(MessageType.GAME_STATUS)
                .data(GameStatusResponse.GameStatusData.builder()
                        .hostId(roomInfo != null ? roomInfo.getHostId() : null)
                        .title(roomInfo != null ? roomInfo.getTitle() : null)
                        .currentUsers(allPlayers != null ? allPlayers.size() : 0)
                        .maxUsers(roomInfo != null ? roomInfo.getMaxUsers() : 0)
                        .status(roomInfo != null ? roomInfo.getStatus() : RoomStatus.WAITING)
                        .userList(userList)
                        .build())
                .build();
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
        
        // Broadcast Update
        GameStatusResponse gameStatusResponse = buildGameStatusResponse(roomId);
        roomBroadcastService.broadcastGameStatus(roomId, gameStatusResponse);
    }

    public void cleanUpDisconnectedSession(String sessionId) {
        SocketSessionInfo sessionInfo = redisRoomRepository.getSocketSession(sessionId);
        if (sessionInfo != null) {
            String roomId = sessionInfo.getRoomId();
            String userId = sessionInfo.getUserId();

            log.info("Auto-leaving room due to disconnect - userId: {}, roomId: {}", userId, roomId);

            leaveRoom(roomId, userId);
            redisRoomRepository.deleteSocketSession(sessionId);
        }
    }
}
