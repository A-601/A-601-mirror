// src/api/services/game.service.js
import { socketService } from './socket.service'
import { useAppStore } from '../../store'

class GameService {
  introTimer = null
  pirateTimer = null
  nightResultTimer = null
  endingTimer = null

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
      // console.log('[gameService] subscribeJudgeResult: already subscribed', { roomId: rid, day: d })
      return true
    }

    this.currentRoomId = rid
    this.subscribedJudgeDays.add(key)

    socketService.subscribe(`/topic/rooms/${rid}/judge/${d}`, (message) => {
      this.handleJudgeResult(message)
    })

    // console.log('[gameService] subscribeJudgeResult: subscribed', { roomId: rid, day: d })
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
      // console.log('[gameService] submitDefense: PUB success', { roomId: rid, day: d })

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
      // console.log('[gameService] submitDefense: POST success', result)


      return { success: true, data: result }
    } catch (error) {
      console.error('[gameService] submitDefense: error', error)
      return { success: false, error: error.message }
    }
  }

  // =========================
  // Incoming Messages
  // =========================
  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()

    switch (type) {
      case 'JUDGMENT': {
        // console.log('⚖️ [gameService] JUDGMENT 수신:', data)

        // ✅ 1. store에 판결 결과 저장
        store.setJudgeResult?.(data)
        // console.log('📦 [gameService] judgeResult 저장 완료')

        // ✅ 2. judgment 스테이지로 전환
        store.setStage('judgment')
        // console.log('🎬 [gameService] stage → judgment로 전환')

        // ✅ 3. 15초 후 다음 스테이지로 이동
        setTimeout(() => {
          const s = useAppStore.getState()
          const next = s.pendingStage || 'night'
          // console.log(`🚀 AI 연출 종료 -> ${next}로 이동`)
          s.setStage(next)
          s.setPendingStage(null)
          s.setJudgeResult?.(null)
        }, 15000)

        return
      }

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

        // ✅✅ (최우선) 어떤 이유든 사망자 userId는 무조건 누적 저장
        const deadUid = data?.userId != null ? String(data.userId).trim() : ''
        if (deadUid) {
          store.markDeadUser?.(deadUid)
        }

        // =========================
        // 1) PIRATEKILL 연출 (기존 정책 유지)
        // =========================
        if (String(reason ?? '').trim() === 'PIRATEKILL') {
          const targetUserId = deadUid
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

        // =========================
        // 2) 그 외 모든 PLAYER_DEATH:
        // - 컴포넌트 전환은 없음(요구사항)
        // - 단, night일 때만 기존처럼 result 연출 유지
        // =========================
        if (store.currentStage !== 'night') {
          // ✅✅ 사망 처리(숨김/송신차단)는 deadUserIds 기반이므로 여기서 종료
          return
        }

        // ✅ night 결과 연출 (기존 로직 유지)
        const userId = deadUid || null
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
        // ✅✅ ending만 차단. lobby에 있어도 phase로 복구 가능해야 함.
        if (store.currentStage === 'ending') return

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

        // ✅ DAY 시작 시 턴 수 업데이트
        if (phase === 'DAY') {
          const turn = Number(data?.turn ?? 0)
          if (Number.isFinite(turn) && turn >= 1) {
            store.setCurrentTurn?.(turn)
            // console.log('🎬 GAME_PHASE: DAY turn updated:', turn)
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

        // ✅✅ GAME_START(개인)이 아직 안 와서 isGameStarted=false여도,
        // 다음 스테이지를 pending으로 저장해두면 GAME_START가 와서 intro 끝날 때 정상 진입 가능
        if (!store.isGameStarted) {
          store.setPendingStage?.(nextStage)
          return
        }

        // ✅ 특수 화면(해적/결과/롤인트로/판결/ai 연출) 중이면 바로 전환하지 말고 pending에 보관
        if (
          store.currentStage === 'pirate' ||
          store.currentStage === 'result' ||
          store.currentStage === 'judgment' ||
          store.currentStage === 'ai' || // ⭐ phase 상관없이 ai 스테이지면 일단 대기!
          store.isIntroRoleShowing
        ) {
          // console.log(`⏳ [Wait] ${store.currentStage} 연출 중. ${nextStage}를 pending에 보관.`)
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

  /**
   * ✅ AI 판결 결과 처리
   * topic: /topic/rooms/{roomId}/judge/{day}
   */
  handleJudgeResult(message) {
    // console.log('[gameService] handleJudgeResult:', message)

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
