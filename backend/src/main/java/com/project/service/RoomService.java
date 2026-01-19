package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import com.project.domain.type.RoomStatus;
import com.project.domain.user.User;
import com.project.dto.*;
import java.util.*;
import java.util.stream.Collectors;

import com.project.dto.RoomCheckJoinResponse;
import com.project.dto.RoomCheckTitleResponse;
import com.project.dto.RoomCreateRequest;
import com.project.dto.RoomCreateResponse;
import com.project.dto.RoomDetailResponse;
import com.project.dto.RoomJoinRequest;
import com.project.dto.RoomJoinResponse;
import com.project.dto.RoomUpdateRequest;
import com.project.dto.room.RoomDto;
import com.project.dto.room.RoomListResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoomService {

    private final RedisRoomRepository redisRoomRepository;
    private final LiveKitService liveKitService;
//    private final SimpMessageSendingOperations messagingTemplate;

    private static final int ROOM_CAPACITY_6 = 6;
    private static final int ROOM_CAPACITY_8 = 8;

//    public void syncPlayerSession(String roomId, String userId, String sessionId) {
//        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
//        if (player != null) {
//            player.setSocketSessionId(sessionId);
//            player.setStatus("ONLINE");
//            redisRoomRepository.addPlayer(roomId, player);
//
//            // Save Session Mapping for Disconnect Handling
//            redisRoomRepository.saveSocketSession(sessionId, roomId, userId);
//
//            log.info("Mapped Session ID {} to User {} in Room {}", sessionId, userId, roomId);
//
//            // Send update to room subscribers
//            messagingTemplate.convertAndSend("/sub/room/" + roomId,
//                Map.of("type", "PLAYER_UPDATE", "roomId", roomId, "player", player)
//            );
//        } else {
//             log.warn("Sync Session failed: Player {} not found in Room {}", userId, roomId);
//        }
//    }

    public RoomListResponse getRoomList(int page, int size) {
        List<RoomDto> allRooms = getAllRooms();
        int start = (page - 1) * size;
        int end = Math.min(start + size, allRooms.size());
        List<RoomDto> pagedContent = new ArrayList<>();
        if (start < allRooms.size()) {
            pagedContent = allRooms.subList(start, end);
        }
        return RoomListResponse.builder().content(pagedContent).totalPage((int) Math.ceil((double) allRooms.size() / size)).totalElements(allRooms.size()).build();
    }

//    public RoomListResponse searchRooms(String keyword, int page, int size) {
//        List<RoomDto> allRooms = getAllRooms();
//        List<RoomDto> filtered = allRooms.stream().filter(r -> r.getTitle().contains(keyword)).collect(Collectors.toList());
//        int start = (page - 1) * size;
//        int end = Math.min(start + size, filtered.size());
//        List<RoomDto> pagedContent = new ArrayList<>();
//        if (start < filtered.size()) {
//            pagedContent = filtered.subList(start, end);
//        }
//        return RoomListResponse.builder().content(pagedContent).totalPage((int) Math.ceil((double) filtered.size() / size)).totalElements(filtered.size()).build();
//    }
    
    private List<RoomDto> getAllRooms() {
        return redisRoomRepository.getAllRoomIds().stream().map(id -> {
            RoomInfo info = redisRoomRepository.getRoomInfo(id);
            if (info == null) return null;
            int currUsers = redisRoomRepository.getAllPlayers(id).size();
            return RoomDto.builder().roomId(id).title(info.getTitle()).isPrivate(info.getPassword() != null && !info.getPassword().isEmpty()).currUsers(currUsers).maxUsers(info.getMaxUsers()).status(info.getStatus()).build();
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
        RoomInfo roomInfo = RoomInfo.builder().hostId(user.getLoginId()).title(request.getTitle()).password(Boolean.TRUE.equals(request.getIsPrivate()) ? request.getPin() : null).maxUsers(request.getMaxUsers()).status(RoomStatus.WAITING.name()).phase("DAY").currentTurn(1).build();
        redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        redisRoomRepository.addTitle(request.getTitle());
        return RoomCreateResponse.builder().roomId(roomId).title(request.getTitle()).build();
    }
    
    public RoomCreateResponse updateRoom(RoomUpdateRequest request, User user) {
         String roomId = null;
         RoomInfo targetRoom = null;
         for (String id : redisRoomRepository.getAllRoomIds()) {
             RoomInfo info = redisRoomRepository.getRoomInfo(id);
             if (info != null && info.getHostId().equals(user.getLoginId())) {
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
         return RoomCreateResponse.builder().roomId(roomId).title(targetRoom.getTitle()).build();
    }

    public RoomCheckJoinResponse checkJoin(String roomId) {
        RoomInfo info = redisRoomRepository.getRoomInfo(roomId);
        if (info == null) return RoomCheckJoinResponse.builder().canJoin(false).build();
        int curr = redisRoomRepository.getAllPlayers(roomId).size(); // Note: getAllPlayers is correct
        return RoomCheckJoinResponse.builder().canJoin(curr < info.getMaxUsers() && RoomStatus.WAITING.name().equals(info.getStatus())).build();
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

        if (redisRoomRepository.getPlayer(roomId, user.getLoginId()) == null) {
            int currentCount = redisRoomRepository.getAllPlayers(roomId).size();
            if (currentCount >= roomInfo.getMaxUsers()) {
                return RoomJoinResponse.builder().message("이미 참여 인원이 가득 찼습니다.").build();
            }
        }

        // 4. 플레이어 정보 Redis 저장
        RoomPlayer player = RoomPlayer.builder()
                .userId(user.getLoginId())
                .nickname(user.getNickname())
                .profileImg(String.valueOf(user.getProfileImgId())) // TODO: ID -> URL 변환 로직 필요
                .role("NONE")
                .isAlive(true)
                .status("ONLINE")
                .socketSessionId(null) // 소켓 연결 전이므로 null
                .build();
        
        redisRoomRepository.addPlayer(roomId, player);

        // 정원 초과 시 상태 변경 (WAITING -> FULL)
        int updatedCount = redisRoomRepository.getAllPlayers(roomId).size();
        if (RoomStatus.WAITING.name().equals(roomInfo.getStatus()) && updatedCount >= roomInfo.getMaxUsers()) {
            roomInfo.setStatus(RoomStatus.FULL.name());
            redisRoomRepository.saveRoomInfo(roomId, roomInfo);
        }

        // 5. LiveKit 토큰 발급
        String token = liveKitService.createToken(roomId, user.getLoginId(), null);

        // 6. 방장 여부 확인
        boolean isHost = roomInfo.getHostId().equals(user.getLoginId());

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

        redisRoomRepository.removePlayer(roomId, userId);

        Map<String, RoomPlayer> remainingPlayers = redisRoomRepository.getAllPlayers(roomId);
        if (remainingPlayers.isEmpty()) {
            redisRoomRepository.deleteRoomInfo(roomId);
            redisRoomRepository.removeTitle(info.getTitle());
        } else {
            // 방장 위임
            if (info.getHostId().equals(userId)) {
                String newHostId = remainingPlayers.keySet().iterator().next();
                info.setHostId(newHostId);
                // saveRoomInfo는 아래 상태 변경 로직에서 통합 처리하거나 여기서 저장
            }
            
            // FULL 상태였다면 다시 WAITING으로 변경
            if (RoomStatus.FULL.name().equals(info.getStatus())) {
                info.setStatus(RoomStatus.WAITING.name());
            }
            // 변경된 정보 저장
            redisRoomRepository.saveRoomInfo(roomId, info);
        }        
        // 방 유저에게 알리기
//        try {
//            messagingTemplate.convertAndSend("/sub/room/" + roomId,
//                Map.of("type", "PLAYER_LEFT", "roomId", roomId, "userId", userId)
//            );
//        } catch (Exception e) {
//            log.error("Failed to broadcast leave message", e);
//        }
    }

//    public void cleanUpDisconnectedSession(String sessionId) {
//         SocketSessionInfo sessionInfo = redisRoomRepository.getSocketSession(sessionId);
//         if (sessionInfo != null) {
//             String roomId = sessionInfo.getRoomId();
//             String userId = sessionInfo.getUserId();
//
//             RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
//
//             // 방 정보가 존재할 때만 로직 수행
//             if (roomInfo != null) {
//                 // 1. 대기 상태(WAITING or FULL) -> 즉시 퇴장 및 방장 위임/방 삭제 처리
//                 if (RoomStatus.WAITING.name().equals(roomInfo.getStatus()) || RoomStatus.FULL.name().equals(roomInfo.getStatus())) {
//                     log.info("User {} disconnected from LOBBY (WAITING/FULL) room {}. Removing user.", userId, roomId);
//                     leaveRoom(roomId, userId);
//                 }
//                 // 2. 게임 중(INGAME) -> 플레이어 삭제하지 않고 OFFLINE 상태로 변경 (재접속/AI 대타 등 고려)
//                 else {
//                     log.info("User {} disconnected from INGAME room {}. Marking OFFLINE only.", userId, roomId);
//                     handleInGameDisconnect(roomId, userId);
//                 }
//             } else {
//                 log.warn("Room {} info not found for disconnected user {}", roomId, userId);
//             }
//
//             // 3. 소켓 세션 매핑은 무조건 삭제 (해당 연결은 종료됨)
//             redisRoomRepository.deleteSocketSession(sessionId);
//         } else {
//             log.warn("Disconnected Session ID {} had no mapped User/Room info in Redis.", sessionId);
//         }
//    }

//    private void handleInGameDisconnect(String roomId, String userId) {
//        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
//        if (player != null) {
//            player.setStatus("OFFLINE");
//            player.setSocketSessionId(null);
//            redisRoomRepository.addPlayer(roomId, player);
//
//            // 다른 플레이어들에게 연결 끊김 알림 (UI 표시용)
//            messagingTemplate.convertAndSend("/sub/room/" + roomId,
//                Map.of("type", "PLAYER_OFFLINE", "roomId", roomId, "userId", userId)
//            );
//        }
//    }
}
