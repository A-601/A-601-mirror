// src/api/services/game.service.js
import { socketService } from './socket.service'
import { useAppStore } from '../../store'

class GameService {
  introTimer = null
  pirateTimer = null

  // ✅ AI 판결 구독 추적
  subscribedJudgeDays = new Set()
  currentRoomId = null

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

  /**
   * ✅ AI 판결 결과 구독
   * destination: /topic/rooms/{roomId}/judge/{day}
   */
  subscribeJudgeResult(roomId, day) {
    const rid = String(roomId ?? '').trim()
    const d = Number(day)

    if (!rid || !Number.isFinite(d) || d < 1) {
      console.warn('[gameService] subscribeJudgeResult: invalid params', { roomId: rid, day: d })
      return false
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] subscribeJudgeResult: socket not connected')
      return false
    }

    const key = `${rid}-${d}`
    if (this.subscribedJudgeDays.has(key)) {
      console.log('[gameService] subscribeJudgeResult: already subscribed', { roomId: rid, day: d })
      return true
    }

    this.currentRoomId = rid
    this.subscribedJudgeDays.add(key)

    socketService.subscribe(`/topic/rooms/${rid}/judge/${d}`, (message) => {
      this.handleJudgeResult(message)
    })

    console.log('[gameService] subscribeJudgeResult: subscribed', { roomId: rid, day: d })
    return true
  }

  /**
   * ✅ 변론 제출 (WebSocket PUB + HTTP POST)
   * PUB: /app/game/defense/success/{roomId}/{day}
   * POST: /api/games/defenses/submit/{roomId}/{day}
   */
  async submitDefense(roomId, day, defenseText) {
    const rid = String(roomId ?? '').trim()
    const d = Number(day)
    const text = String(defenseText ?? '').trim()

    if (!rid || !Number.isFinite(d) || d < 1) {
      console.warn('[gameService] submitDefense: invalid params', { roomId: rid, day: d })
      return { success: false, error: 'Invalid parameters' }
    }

    if (!socketService.isConnected) {
      console.warn('[gameService] submitDefense: socket not connected')
      return { success: false, error: 'Socket not connected' }
    }

    try {
      // ✅ 1. WebSocket PUB (제출 완료 알림, timeout 체크용)
      socketService.publish(`/app/game/defense/success/${rid}/${d}`, {})
      console.log('[gameService] submitDefense: PUB success', { roomId: rid, day: d })

      // ✅ 2. HTTP POST (실제 변론 내용 저장)
      const token = sessionStorage.getItem('access_token')
      const headers = { 'Content-Type': 'application/json' }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`/api/games/defenses/submit/${rid}/${d}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text }),
      })

      if (!response.ok) {
        console.error('[gameService] submitDefense: HTTP error', response.status)
        return { success: false, error: `HTTP ${response.status}` }
      }

      const result = await response.json()
      console.log('[gameService] submitDefense: POST success', result)

      return { success: true, data: result }
    } catch (error) {
      console.error('[gameService] submitDefense: error', error)
      return { success: false, error: error.message }
    }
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

        // ✅ DAY 시작 시 턴 수 업데이트
        if (phase === 'DAY') {
          const turn = Number(data?.turn ?? 0)
          if (Number.isFinite(turn) && turn >= 1) {
            store.setCurrentTurn?.(turn)
            console.log('🎬 GAME_PHASE: DAY turn updated:', turn)
          }
        }

        // ✅ DEFENSE 시작 시 판결 결과 구독
        if (phase === 'DEFENSE') {
          const roomId = this.currentRoomId || sessionStorage.getItem('roomId')
          const currentTurn = store.currentTurn || 1
          if (roomId) {
            this.subscribeJudgeResult(roomId, currentTurn)
          }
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
   * ✅ AI 판결 결과 처리
   * topic: /topic/rooms/{roomId}/judge/{day}
   */
  handleJudgeResult(message) {
    console.log('[gameService] handleJudgeResult:', message)

    // ✅ window event로 ResultAi에 전달
    window.dispatchEvent(
      new CustomEvent('judge-result', {
        detail: message,
      })
    )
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
