// src/api/services/game.service.js
import { socketService } from './socket.service'
import { useAppStore } from '../../store'

class GameService {
  introTimer = null
  pirateTimer = null

  clearIntroTimer() {
    if (this.introTimer) {
      clearTimeout(this.introTimer)
      this.introTimer = null
    }
  }

  clearPirateTimer() {
    if (this.pirateTimer) {
      clearTimeout(this.pirateTimer)
      this.pirateTimer = null
    }
  }

  // =========================
  // Outgoing Actions (publish)
  // =========================

  /**
   * ✅ ALIEN 처형 요청
   * destination: /app/game/action/alien/{roomId}
   * body: { targetUserId }
   */
  alienKill(roomId, targetId) {
    const rid = String(roomId ?? '').trim()
    const tid = String(targetId ?? '').trim()

    if (!rid || !tid) {
      console.warn('[gameService] alienKill: missing ids', { roomId: rid, targetId: tid })
      return false
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] alienKill: socket not connected')
      return false
    }

    socketService.publish(`/app/game/action/alien/${rid}`, {
      targetUserId: tid,
    })

    return true
  }

  /**
   * ✅ PIRATE 처형 요청
   * destination: /app/game/action/pirate/{roomId}
   * body: { targetUserId }
   */
  pirateKill(roomId, targetId) {
    const rid = String(roomId ?? '').trim()
    const tid = String(targetId ?? '').trim()

    if (!rid || !tid) {
      console.warn('[gameService] pirateKill: missing ids', { roomId: rid, targetId: tid })
      return false
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] pirateKill: socket not connected')
      return false
    }

    socketService.publish(`/app/game/action/pirate/${rid}`, {
      targetUserId: tid,
    })

    return true
  }

  // =========================
  // Incoming Messages
  // =========================

  /**
   * room topic에서 오는 게임 메시지 처리 (브로드캐스트)
   */
  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'PLAYER_DEATH': {
        const reason = String(data?.reason ?? '').trim()
        if (reason !== 'PIRATEKILL') return

        // 서버는 userId(숫자 문자열)를 줌
        const targetUserId = String(data?.userId ?? '').trim()
        if (!targetUserId) return

        // userId -> nickName 매핑 (lobbySlice.userList 기반)
        const userList = store.userList || []
        const found = userList.find((u) => String(u?.userId) === targetUserId)
        const targetName = found?.nickName ?? `Player${targetUserId}`

        // ✅ 결과 정보 저장 + pirate stage 진입
        store.startPirateResult?.({
          targetUserId,
          targetName,
        })

        // ✅ pirate 화면 10초 유지 후 pendingStage(대개 night)로 이동
        this.clearPirateTimer()
        this.pirateTimer = setTimeout(() => {
          const s = useAppStore.getState()
          s.completePirateResult?.()
        }, 10000)

        return
      }

      case 'GAME_PHASE': {
        const phase = data?.phase

        // server timing
        const durationMs = Number(data?.duration ?? 0)
        const timerEnd = Number(data?.timerEnd ?? 0)

        // ✅ timerEnd 우선 저장 (없으면 fallback: now + duration)
        if (Number.isFinite(timerEnd) && timerEnd > 0) {
          store.setTimerEndMs?.(timerEnd)
        } else if (Number.isFinite(durationMs) && durationMs > 0) {
          store.setTimerEndMs?.(Date.now() + durationMs)
        }

        // ✅ duration(ms) -> seconds
        if (Number.isFinite(durationMs) && durationMs > 0) {
          const seconds = Math.max(1, Math.ceil(durationMs / 1000))
          store.setPhaseSeconds?.(seconds)
        }

        // phase -> stage 매핑
        const phaseToStage = {
          DAY: 'morning',
          NIGHT: 'night',
          DEFENSE: 'ai',
        }

        const nextStage = phaseToStage[phase]
        if (!nextStage) return

        // ✅ (핵심) pirate 결과 화면 중이면 즉시 전환 금지 → pendingStage에만 저장
        if (store.currentStage === 'pirate') {
          store.setPendingStage?.(nextStage)
          console.log('🎬 GAME_PHASE (pirate hold):', phase, '→ pending:', nextStage)
          return
        }

        // ✅ 인트로(roll 5초) 중이면 stage 전환은 보류하고 pendingStage만 갱신
        if (store.isIntroRoleShowing) {
          store.setPendingStage?.(nextStage)
          console.log('🎬 GAME_PHASE (intro hold):', phase, '→ pending:', nextStage)
          return
        }

        // ✅ 인트로/게이트가 끝났으면 즉시 전환
        if (store.currentStage !== nextStage) {
          store.setStage(nextStage)
          console.log('🎬 GAME_PHASE:', phase, '→', nextStage)
        }
        return
      }

      default:
        return
    }
  }

  /**
   * 개인 topic에서 오는 게임 메시지 처리 (DM)
   */
  handlePersonalMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'GAME_START': {
        // ✅ role은 반드시 data로
        store.setGameStarted(data)

        // 5초 동안 roll 유지 후 pendingStage(있으면)로 이동, 없으면 morning
        this.clearIntroTimer()
        this.introTimer = setTimeout(() => {
          const s = useAppStore.getState()
          const next = s.pendingStage || 'morning'
          s.setStage(next)
          s.finishIntroRole?.()
        }, 5000)

        return
      }

      default:
        return
    }
  }
}

export const gameService = new GameService()
