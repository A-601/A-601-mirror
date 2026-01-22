package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.domain.redis.RoomPlayer;
import com.project.domain.redis.SocketSessionInfo;
import com.project.domain.type.RoomStatus;
import com.project.dto.RoomConnectResponse;
import com.project.dto.room.RoomJoinRequest;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * 방 연결 서비스
 * 핵심 규칙 (RULE):
 * 1. 사용자가 이미 다른 방에 연결되어 있는지 확인
 *    → 있으면: 기존 방으로 재연결 (웹소켓 세션만 업데이트)
 *    → 없으면: RULE 2 진행
 * 2. 요청한 방에 새로 연결 시도
 *    - 방 존재 여부 확인
 *    - 비밀번호 검증 (비공개 방인 경우만)
 *      * password == null or ""  → 공개 방 (검증 스킵)
 *      * password != "" → 비공개 방 (검증 필수)
 *    - 인원 확인
 *    - 플레이어 추가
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
     * WebSocket 방 연결 처리
     * 주의: 이 메서드는 사용자가 이미 HTTP joinRoom을 통해 Redis에 등록된 상태에서만 호출되어야 함.
     * 여기서는 WebSocket Session ID를 업데이트하고 입장 알림을 보냄.
     */
    public RoomConnectResponse connectToRoom(String userId, String socketSessionId, String roomId, RoomJoinRequest request) {
        log.info("WebSocket 연결 요청 - userId: {}, roomId: {}, sessionId: {}", userId, roomId, socketSessionId);

        // 1. 방 존재 여부 확인
        RoomInfo roomInfo = redisRoomRepository.getRoomInfo(roomId);
        if (roomInfo == null) {
            return RoomConnectResponse.builder()
                    .message("방이 존재하지 않습니다.")
                    .success(false)
                    .build();
        }

        // 2. 플레이어 정보 조회 (이미 joinRoom을 통해 등록되어 있어야 함)
        RoomPlayer player = redisRoomRepository.getPlayer(roomId, userId);
        if (player == null) {
            log.warn("플레이어 정보 없음 (HTTP Join 필수) - userId: {}, roomId: {}", userId, roomId);
            return RoomConnectResponse.builder()
                    .message("먼저 방 참가를 요청해야 합니다.")
                    .success(false)
                    .build();
        }

        // 3. 정보 업데이트
        player.setSocketSessionId(socketSessionId);
        player.setStatus("ONLINE");
        redisRoomRepository.addPlayer(roomId, player); // updatePlayerInRoom대신 addPlayer 사용 (덮어쓰기)

        // SessionInfo 저장 (Disconnect 시 처리를 위해)
        redisRoomRepository.saveSocketSession(socketSessionId, roomId, userId); // 매개변수 순서 확인 필요 (sessionId, roomId, userId) vs (sessionId, info)
        log.info("Socket Session 매핑 저장 - sessionId: {}", socketSessionId);

        // 4. 입장 알림 브로드캐스트
        // joinRoom에서는 토큰만 받고, 실제 입장 알림은 소켓 연결 시점에 보냄
        broadcastService.notifyUserJoined(roomId, userId);

        // 5. 소켓 연결 시 현재 게임 상태 전송
        broadcastService.broadcastGameStatusOnConnect(roomId);

        boolean isHost = roomInfo.getHostId().equals(userId);

        return RoomConnectResponse.builder()
                .message("연결 성공")
                .roomId(roomId)
                .success(true)
                .isHost(isHost)
                .build();
    }
}
