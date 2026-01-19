package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import com.project.domain.type.RoomStatus;
import com.project.dto.RoomConnectRequest;
import com.project.dto.RoomConnectResponse;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * 방 연결 서비스
 *
 * 핵심 규칙 (RULE):
 * 1. 사용자가 이미 다른 방에 연결되어 있는지 확인
 *    → 있으면: 기존 방으로 재연결 (웹소켓 세션만 업데이트)
 *    → 없으면: RULE 2 진행
 *
 * 2. 요청한 방에 새로 연결 시도
 *    - 방 존재 여부 확인
 *    - 비밀번호 검증 (비공개 방인 경우만)
 *      * password == null or ""  → 공개 방 (검증 스킵)
 *      * password != "" → 비공개 방 (검증 필수)
 *    - 인원 확인
 *    - 플레이어 추가
 *
 * Redis 구조:
 * - room:{roomId} → RoomInfo (방 정보)
 * - room:{roomId}:players → RoomPlayer Set (방의 플레이어들)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RoomConnectionService {

    private final RedisRoomRepository redisRoomRepository;
    private final RoomBroadcastService broadcastService;

    /**
     * 방 연결 프로세스 (Session 중심)
     *
     * 플로우:
     * 1. Session 정보 확인: sessionId로 기존 방 연결 여부 확인
     * 2. 기존 방이 있으면: 다른 방인 경우 퇴장 처리
     * 3. 새로운 방 연결: 방 존재 여부 → 비밀번호 → 인원 → 추가
     * 4. Session 정보 저장: sessionId → SocketSessionInfo(roomId, userId)
     *
     * @param userId 사용자 ID (JWT에서 추출)
     * @param socketSessionId WebSocket 세션 ID (STOMP sessionId)
     * @param request 클라이언트 요청 { roomId, password }
     * @return 연결 결과 응답
     */
    public RoomConnectResponse connectToRoom(String userId, String socketSessionId, RoomConnectRequest request) {
        log.info("[SESSION-RULE-1] 세션 정보 확인 - sessionId: {}, userId: {}", socketSessionId, userId);

        // ============================================================
        // RULE 1: 세션 기반 기존 방 확인
        // ============================================================
        Optional<SocketSessionInfo> sessionOpt = redisRoomRepository.getSocketSession(socketSessionId);

        if (sessionOpt.isPresent()) {
            SocketSessionInfo session = sessionOpt.get();
            String oldRoomId = session.getRoomId();
            
            // 다른 방으로 이동 시, 기존 방에서 나감
            if (!oldRoomId.equals(request.getRoomId())) {
                log.info("🔄 다른 방으로 이동 - sessionId: {}, userId: {}, 기존 방: {}, 새 방: {}", 
                        socketSessionId, userId, oldRoomId, request.getRoomId());
                
                // 기존 방에서 사용자 제거 + 퇴장 알림
                disconnectFromRoom(oldRoomId, userId);
            } else {
                // 같은 방으로 재연결
                log.info("✅ 기존 방으로 재연결 - sessionId: {}, userId: {}, roomId: {}", 
                        socketSessionId, userId, oldRoomId);

                // Redis에서 플레이어 정보 조회
                Optional<RoomPlayer> playerOpt = redisRoomRepository.findPlayerInRoom(oldRoomId, userId);
                if (playerOpt.isPresent()) {
                    RoomPlayer player = playerOpt.get();

                    // 플레이어 상태 업데이트
                    player.setSocketSessionId(socketSessionId);
                    player.setStatus("ONLINE");  // OFFLINE → ONLINE
                    redisRoomRepository.updatePlayerInRoom(oldRoomId, player);

                    log.info("🔄 플레이어 상태 업데이트 - sessionId: {}", socketSessionId);

                    // 방장 여부 확인
                    Optional<RoomInfo> roomInfoOpt = redisRoomRepository.findRoom(oldRoomId);
                    boolean isHost = roomInfoOpt.isPresent() && roomInfoOpt.get().getHostId().equals(userId);

                    return RoomConnectResponse.builder()
                            .message("참가 성공")
                            .roomId(oldRoomId)
                            .success(true)
                            .isHost(isHost)
                            .build();
                }
            }
        }

        // ============================================================
        // RULE 2: 새로운 방 연결 시도
        // ============================================================
        log.info("[SESSION-RULE-2] 새로운 방 연결 - roomId: {}", request.getRoomId());

        // 1️⃣ 방 존재 여부 확인 (없으면 자동 생성)
        Optional<RoomInfo> roomOptional = redisRoomRepository.findRoom(request.getRoomId());
        RoomInfo room;
        
        if (!roomOptional.isPresent()) {
            // 방이 없으면 자동 생성 (테스트용)
            log.info("📍 새로운 방 자동 생성 - roomId: {}", request.getRoomId());
            room = RoomInfo.builder()
                    .hostId(userId)  // 현재 사용자가 방장
                    .title(request.getRoomId())  // 제목은 roomId와 동일
                    .password(request.getPassword() != null ? request.getPassword() : "")
                    .maxUsers(4)  // 기본값: 최대 4명
                    .status(RoomStatus.WAITING)
                    .phase("DAY")
                    .currentTurn(1)
                    .build();
            redisRoomRepository.saveRoomInfo(request.getRoomId(), room);
            log.info("✅ 방 생성 완료 - roomId: {}", request.getRoomId());
        } else {
            room = roomOptional.get();
        }

        // 2️⃣ 비밀번호 검증
        // 주의: password가 null 또는 ""(빈 문자열)이면 공개 방 → 검증 스킵
        boolean isPrivateRoom = room.getPassword() != null && !room.getPassword().isEmpty();

        if (isPrivateRoom) {
            // 비공개 방이면 비밀번호 검증 필수
            if (!room.getPassword().equals(request.getPassword())) {
                log.warn("비밀번호 불일치 - roomId: {}, userId: {}", request.getRoomId(), userId);
                return RoomConnectResponse.builder()
                        .message("비번이 틀렸습니다.")
                        .success(false)
                        .build();
            }
            log.info("✅ 비밀번호 검증 성공");
        } else {
            // 공개 방이면 비밀번호 검증 스킵
            log.info("ℹ️ 공개 방 - 비밀번호 검증 불필요");
        }

        // 3️⃣ 방 인원 확인
        int playerCount = redisRoomRepository.getRoomPlayerCount(request.getRoomId());
        if (playerCount >= room.getMaxUsers()) {
            log.warn("방이 가득 참 - roomId: {}, 현재: {}, 최대: {}",
                    request.getRoomId(), playerCount, room.getMaxUsers());
            return RoomConnectResponse.builder()
                    .message("이미 다 찬 방입니다.")
                    .success(false)
                    .build();
        }

        // 4️⃣ 방에 플레이어 추가
        RoomPlayer newPlayer = RoomPlayer.builder()
                .userId(userId)
                .socketSessionId(socketSessionId)
                .status("ONLINE")
                .isAlive(true)
                .role("NONE")  // 게임 시작 시 할당됨
                .build();

        redisRoomRepository.addPlayerToRoom(request.getRoomId(), newPlayer);
        log.info("✅ 플레이어 추가 - userId: {}, roomId: {}", userId, request.getRoomId());

        // Session 정보 저장 (sessionId → SocketSessionInfo)
        SocketSessionInfo sessionInfo = new SocketSessionInfo(request.getRoomId(), userId);
        redisRoomRepository.saveSocketSession(socketSessionId, sessionInfo);
        log.info("📌 Session 정보 저장 - sessionId: {}, roomId: {}, userId: {}", 
                socketSessionId, request.getRoomId(), userId);

        // 5️⃣ 다른 사용자들에게 입장 알림
        broadcastService.notifyUserJoined(request.getRoomId(), userId);

        // 방장 여부 확인
        boolean isHost = room.getHostId().equals(userId);

        return RoomConnectResponse.builder()
                .message("참가 성공")
                .roomId(request.getRoomId())
                .success(true)
                .isHost(isHost)
                .build();
    }

    /**
     * 모든 방을 순회하여 userId가 존재하는 방 찾기
     *
     * 구현:
     * - Redis에서 room:*:players 패턴 검색
     * - 각 Set에서 userId 찾기
     * - 첫 번째로 찾은 방 ID 반환
     *
     * @param userId 찾을 사용자 ID
     * @return 사용자가 연결된 방 ID (Optional)
     */
    private Optional<String> findUserInRooms(String userId) {
        return redisRoomRepository.findRoomByUserId(userId);
    }

    /**
     * 방에서 연결 해제 (Session 기반)
     *
     * @param roomId 나갈 방 ID
     * @param userId 나갈 사용자 ID
     * @param sessionId WebSocket 세션 ID (선택)
     */
    public void disconnectFromRoom(String roomId, String userId, String sessionId) {
        redisRoomRepository.removePlayerFromRoom(roomId, userId);
        
        // Session은 유지하되 roomId만 null로 설정 (세션은 살아있음)
        if (sessionId != null) {
            redisRoomRepository.updateSocketSessionRoom(sessionId, null);
            log.info("📌 Session의 roomId를 null로 업데이트 - sessionId: {}", sessionId);
        }
        
        log.info("👋 방 연결 해제 - userId: {}, roomId: {}", userId, roomId);

        // 다른 사용자들에게 퇴장 알림
        broadcastService.notifyUserLeft(roomId, userId);
    }

    /**
     * 방에서 연결 해제 (sessionId 없이)
     *
     * @param roomId 나갈 방 ID
     * @param userId 나갈 사용자 ID
     */
    public void disconnectFromRoom(String roomId, String userId) {
        disconnectFromRoom(roomId, userId, null);
    }

    /**
     * SessionId로 방 연결 해제 (DISCONNECT 이벤트용)
     *
     * @param sessionId WebSocket 세션 ID
     */
    public void disconnectFromRoom(String sessionId) {
        // Session 정보 조회
        Optional<SocketSessionInfo> sessionOpt = redisRoomRepository.getSocketSession(sessionId);
        
        if (!sessionOpt.isPresent()) {
            log.warn("⚠️ sessionId에 해당하는 Session 정보를 찾을 수 없음 - sessionId: {}", sessionId);
            return;
        }

        SocketSessionInfo session = sessionOpt.get();
        String roomId = session.getRoomId();
        String userId = session.getUserId();
        
        disconnectFromRoom(roomId, userId, sessionId);
    }
}