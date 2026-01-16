package com.project.service;

import com.project.domain.redis.RoomInfo;
import com.project.repository.RedisRoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/**
 * 게임 Phase 순환 서비스
 *
 * Phase 순서:
 * 1. DAY (낮) - 10초
 * 2. NIGHT (밤) - 10초
 * 3. DEFENSE (변론) - 10초
 * → 반복
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GamePhaseService {

    private final RedisRoomRepository redisRoomRepository;
    private final SimpMessagingTemplate messagingTemplate;
    
    // 방별 스케줄러 관리
    private final Map<String, ScheduledFuture<?>> roomSchedulers = new ConcurrentHashMap<>();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(10);

    /**
     * 게임 시작 - Phase 순환 시작
     *
     * @param roomId 방 ID
     */
    public void startGame(String roomId) {
        // 이미 실행 중이면 중단
        if (roomSchedulers.containsKey(roomId)) {
            log.warn("⚠️ 이미 게임이 진행 중입니다 - roomId: {}", roomId);
            return;
        }

        log.info("🎮 게임 Phase 순환 시작 - roomId: {}", roomId);

        // 첫 Phase: DAY
        changePhase(roomId, "DAY", "낮입니다.");

        // 10초마다 Phase 순환 스케줄링
        ScheduledFuture<?> future = scheduler.scheduleAtFixedRate(
                () -> cyclePhase(roomId),
                3,  // 첫 실행까지 10초 대기
                3,  // 이후 10초마다 반복
                TimeUnit.SECONDS
        );

        roomSchedulers.put(roomId, future);
        log.info("✅ Phase 순환 스케줄러 등록 - roomId: {}", roomId);
    }

    /**
     * 게임 종료 - Phase 순환 중단
     *
     * @param roomId 방 ID
     */
    public void stopGame(String roomId) {
        ScheduledFuture<?> future = roomSchedulers.remove(roomId);
        
        if (future != null) {
            future.cancel(false);
            log.info("🛑 Phase 순환 중단 - roomId: {}", roomId);
            
            // Phase 초기화
            Optional<RoomInfo> roomOpt = redisRoomRepository.findRoom(roomId);
            if (roomOpt.isPresent()) {
                RoomInfo room = roomOpt.get();
                room.setPhase("DAY");
                room.setCurrentTurn(1);
                redisRoomRepository.saveRoomInfo(roomId, room);
            }
            
            // 게임 종료 알림
            broadcastGameEnd(roomId);
        } else {
            log.warn("⚠️ 진행 중인 게임이 없습니다 - roomId: {}", roomId);
        }
    }

    /**
     * Phase 순환 (DAY → NIGHT → DEFENSE → DAY ...)
     *
     * @param roomId 방 ID
     */
    private void cyclePhase(String roomId) {
        try {
            Optional<RoomInfo> roomOpt = redisRoomRepository.findRoom(roomId);
            
            if (!roomOpt.isPresent()) {
                log.warn("⚠️ 방을 찾을 수 없음 - 스케줄러 중단 - roomId: {}", roomId);
                stopGame(roomId);
                return;
            }

            RoomInfo room = roomOpt.get();
            String currentPhase = room.getPhase();
            String nextPhase;
            String message;

            // Phase 전환 로직
            switch (currentPhase) {
                case "DAY":
                    nextPhase = "NIGHT";
                    message = "밤입니다.";
                    break;
                case "NIGHT":
                    nextPhase = "DEFENSE";
                    message = "변론 시간입니다.";
                    break;
                case "DEFENSE":
                    nextPhase = "DAY";
                    message = "낮입니다.";
                    // 턴 증가
                    room.setCurrentTurn(room.getCurrentTurn() + 1);
                    break;
                default:
                    nextPhase = "DAY";
                    message = "낮입니다.";
            }

            changePhase(roomId, nextPhase, message);

        } catch (Exception e) {
            log.error("Phase 순환 중 오류 - roomId: {}, error: {}", roomId, e.getMessage(), e);
        }
    }

    /**
     * Phase 변경 및 브로드캐스트
     *
     * @param roomId 방 ID
     * @param phase 새로운 Phase
     * @param message 메시지
     */
    private void changePhase(String roomId, String phase, String message) {
        // Redis 업데이트
        Optional<RoomInfo> roomOpt = redisRoomRepository.findRoom(roomId);
        if (roomOpt.isPresent()) {
            RoomInfo room = roomOpt.get();
            room.setPhase(phase);
            redisRoomRepository.saveRoomInfo(roomId, room);
            log.info("🔄 Phase 변경 - roomId: {}, phase: {} → {}, turn: {}", 
                    roomId, room.getPhase(), phase, room.getCurrentTurn());
        }

        // 브로드캐스트
        Map<String, Object> phaseMessage = new HashMap<>();
        phaseMessage.put("event", "PHASE_CHANGE");
        phaseMessage.put("roomId", roomId);
        phaseMessage.put("phase", phase);
        phaseMessage.put("message", message);
        phaseMessage.put("timestamp", System.currentTimeMillis());

        String destination = "/topic/room/" + roomId + "/game-phase";
        messagingTemplate.convertAndSend(destination, phaseMessage);
        log.info("📢 Phase 변경 브로드캐스트 - destination: {}, phase: {}, message: {}", 
                destination, phase, message);
    }

    /**
     * 게임 종료 브로드캐스트
     *
     * @param roomId 방 ID
     */
    private void broadcastGameEnd(String roomId) {
        Map<String, Object> endMessage = new HashMap<>();
        endMessage.put("event", "GAME_END");
        endMessage.put("roomId", roomId);
        endMessage.put("message", "게임이 종료되었습니다.");
        endMessage.put("timestamp", System.currentTimeMillis());

        String destination = "/topic/room/" + roomId + "/game-end";
        messagingTemplate.convertAndSend(destination, endMessage);
        log.info("🏁 게임 종료 브로드캐스트 - roomId: {}", roomId);
    }

    /**
     * 서비스 종료 시 모든 스케줄러 정리
     */
    public void shutdown() {
        roomSchedulers.values().forEach(future -> future.cancel(false));
        scheduler.shutdown();
        log.info("🛑 모든 Phase 스케줄러 종료");
    }
}
