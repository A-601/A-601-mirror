// src/api/services/game.service.js
import { useAppStore } from '../../store'

class GameService {
  introTimer = null

  clearIntroTimer() {
    if (this.introTimer) {
      clearTimeout(this.introTimer)
      this.introTimer = null
    }
  }

  handlePersonalMessage(message) {
    console.log(message)
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'GAME_START': {
        // 1) role 화면으로 진입
        store.setGameStarted(data) // currentStage='role', myRole 세팅
        store.setRoleVariantByRole?.(data?.role)

        // 2) intro 시작 플래그
        store.startIntroRole?.()

        // 3) 5초 후: pendingStage 있으면 그걸로, 없으면 morning으로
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

  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    if (type !== 'GAME_PHASE') return

    const phase = data?.phase
    const durationMs = Number(data?.duration ?? 0)

    // phase → stage
    const phaseToStage = { DAY: 'morning', NIGHT: 'night', DEFENSE: 'ai' }
    const nextStage = phaseToStage[phase]
    if (!nextStage) return

    // ✅ 2) duration 기반 타이머 seconds를 store에 저장(아래 #2에서 사용)
    if (durationMs > 0) {
      const seconds = Math.max(1, Math.ceil(durationMs / 1000))
      store.setPhaseSeconds?.(seconds)
    }

    // ✅ 1) intro(roll 5초) 중이면: stage 전환은 보류
    if (store.isIntroRoleShowing) {
      store.setPendingStage?.(nextStage)
      return
    }

    // intro 끝난 뒤는 즉시 전환
    store.setStage(nextStage)
  }
}

export const gameService = new GameService()
