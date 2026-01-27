// src/api/services/game.service.js
import { socketService } from './socket.service'
import { useAppStore } from '../../store'

class GameService {
  introTimer = null
  pirateTimer = null
  nightResultTimer = null
  endingTimer = null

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

  clearNightResultTimer() {
    if (this.nightResultTimer) {
      clearTimeout(this.nightResultTimer)
      this.nightResultTimer = null
    }
  }

  clearEndingTimer() {
    if (this.endingTimer) {
      clearTimeout(this.endingTimer)
      this.endingTimer = null
    }
  }

  // ✅ GAME_OVER / reset 등에서 한번에 정리용
  clearAllTimers() {
    this.clearIntroTimer()
    this.clearPirateTimer()
    this.clearNightResultTimer()
    this.clearEndingTimer()
  }

  // =========================
  // Outgoing Actions (publish)
  // =========================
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

    socketService.publish(`/app/game/action/alien/${rid}`, { targetUserId: tid })
    return true
  }

  securityPick(roomId, targetId) {
    const rid = String(roomId ?? '').trim()
    const tid = String(targetId ?? '').trim()

    if (!rid || !tid) {
      console.warn('[gameService] securityPick: missing ids', { roomId: rid, targetId: tid })
      return false
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] securityPick: socket not connected')
      return false
    }

    socketService.publish(`/app/game/action/security/${rid}`, { targetUserId: tid })
    return true
  }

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

    socketService.publish(`/app/game/action/pirate/${rid}`, { targetUserId: tid })
    return true
  }

  // ✅ VIDEO_ENGINEER: CCTV 선택
  // destination: /app/game/action/cctv/{roomId}
  // body: { targetUserId: "1" }
  cctvPick(roomId, targetId) {
    const rid = String(roomId ?? '').trim()
    const tid = String(targetId ?? '').trim()

    if (!rid || !tid) {
      console.warn('[gameService] cctvPick: missing ids', { roomId: rid, targetId: tid })
      return false
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] cctvPick: socket not connected')
      return false
    }

    socketService.publish(`/app/game/action/cctv/${rid}`, { targetUserId: tid })
    return true
  }

  // =========================
  // Incoming Messages
  // =========================
  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'GAME_OVER': {
        this.clearAllTimers()

        const winnerTeam = String(data?.winnerTeam ?? '').trim()
        const userList = Array.isArray(data?.userList) ? data.userList : []

        store.startEnding?.({ winnerTeam, userList })

        this.clearEndingTimer()
        this.endingTimer = setTimeout(() => {
          const s = useAppStore.getState()
          s.completeEnding?.()
        }, 7000)

        return
      }

      case 'PLAYER_DEATH': {
        const reason = data?.reason ?? null
        const scenario = data?.Scenario ?? data?.scenario ?? ''

        // 1) PIRATEKILL
        if (String(reason ?? '').trim() === 'PIRATEKILL') {
          const targetUserId = String(data?.userId ?? '').trim()
          if (!targetUserId) return

          const list = store.userList || []
          const found = list.find((u) => String(u?.userId) === targetUserId)
          const targetName = found?.nickName ?? `Player${targetUserId}`

          store.startPirateResult?.({ targetUserId, targetName })

          this.clearPirateTimer()
          this.pirateTimer = setTimeout(() => {
            const s = useAppStore.getState()
            s.completePirateResult?.()
          }, 10000)

          return
        }

        // 2) NIGHT 결과 (night일 때만)
        if (store.currentStage !== 'night') return

        const userId = data?.userId != null ? String(data.userId).trim() : null
        let userName = null

        if (String(reason ?? '').trim() === 'ALIENKILL' && userId) {
          const list = store.userList || []
          const found = list.find((u) => String(u?.userId) === userId)
          userName = found?.nickName ?? `Player${userId}`
        }

        store.setPendingStage?.('morning')

        store.startNightResult?.({ scenario, reason, userId, userName })

        this.clearNightResultTimer()
        this.nightResultTimer = setTimeout(() => {
          const s = useAppStore.getState()
          s.completeNightResult?.()
        }, 10000)

        return
      }

      case 'GAME_PHASE': {
        if (!store.isGameStarted) return
        if (store.currentStage === 'lobby' || store.currentStage === 'ending') return

        const phase = data?.phase
        const durationMs = Number(data?.duration ?? 0)
        const timerEnd = Number(data?.timerEnd ?? 0)

        if (Number.isFinite(timerEnd) && timerEnd > 0) {
          store.setTimerEndMs?.(timerEnd)
        } else if (Number.isFinite(durationMs) && durationMs > 0) {
          store.setTimerEndMs?.(Date.now() + durationMs)
        }

        if (Number.isFinite(durationMs) && durationMs > 0) {
          const seconds = Math.max(1, Math.ceil(durationMs / 1000))
          store.setPhaseSeconds?.(seconds)
        }

        const phaseToStage = { DAY: 'morning', NIGHT: 'night', DEFENSE: 'ai' }
        const nextStage = phaseToStage[phase]
        if (!nextStage) return

        if (store.currentStage === 'pirate') {
          store.setPendingStage?.(nextStage)
          return
        }
        if (store.currentStage === 'result') {
          store.setPendingStage?.(nextStage)
          return
        }
        if (store.isIntroRoleShowing) {
          store.setPendingStage?.(nextStage)
          return
        }

        if (store.currentStage !== nextStage) {
          store.setStage(nextStage)
        }
        return
      }

      default:
        return
    }
  }

  handlePersonalMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'GAME_START': {
        this.clearAllTimers()

        store.setGameStarted(data)

        this.clearIntroTimer()
        this.introTimer = setTimeout(() => {
          const s = useAppStore.getState()

          if (!s.isGameStarted) return
          if (s.currentStage === 'ending' || s.currentStage === 'lobby') return

          const next = s.pendingStage || 'morning'
          s.setStage(next)
          s.finishIntroRole?.()
        }, 5000)

        return
      }

      // ✅✅ ALIEN_PICK (개인 메시지) → UI로 브로드캐스트 (NightContainer가 듣는 이벤트)
      case 'ALIEN_PICK': {
        const targetUserId = String(data?.targetUserId ?? '').trim()
        const confirmed = Boolean(data?.confirmed ?? false)
        const byUserId = String(data?.userId ?? '').trim()

        if (targetUserId) store.setAlienPickTarget?.(targetUserId)

        window.dispatchEvent(
          new CustomEvent('ALIEN_PICK', {
            detail: { targetUserId, confirmed, userId: byUserId },
          })
        )
        return
      }

      // ✅ VIDEO_VIEW (개인 메시지) → UI로 브로드캐스트
      case 'VIDEO_VIEW': {
        const alien = Boolean(message?.alien ?? data?.alien ?? false)

        window.dispatchEvent(
          new CustomEvent('VIDEO_VIEW', {
            detail: { alien },
          })
        )
        return
      }

      default:
        return
    }
  }
}

export const gameService = new GameService()
