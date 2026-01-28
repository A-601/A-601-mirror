// src/store/slices/lobbySlice.js

const STAGES = ['lobby', 'role', 'morning', 'night', 'ai', 'pirate', 'result', 'ending']

export const createLobbySlice = (set, get) => ({
  // ==========================
  // State
  // ==========================
  roomInfo: {
    hostId: null,
    title: '',
    currentUsers: 0,
    maxUsers: 8,
    status: 'WAITING',
  },

  userList: [],

  myUserId: null,
  myRole: null,
  anotherAlien: null,

  isGameStarted: false,
  currentStage: 'lobby',
  currentTurn: 1, // ⭐ 현재 턴 수 (day)

  // ✅ GAME_PHASE duration(ms) → Timer seconds
  phaseSeconds: 60,
  timerEndMs: null, // ✅ 서버 타이머 종료 시간 (timestamp)

  // ✅ Roll 인트로(5초) 게이트용
  isIntroRoleShowing: false,
  pendingStage: null,

  // ✅ PirateResult 표시용
  pirateTargetUserId: null,
  pirateTargetName: null,

  // ✅ NightResult 표시용 (night 끝나고 10초 결과 화면)
  nightResultScenario: null,
  nightResultReason: null,
  nightResultUserId: null,
  nightResultUserName: null,

  // ✅ GAME_OVER(Ending) 표시용
  gameOverWinnerTeam: null,
  gameOverUserList: [],

  // ✅ ALIEN_PICK 하이라이트용 (개인 메시지로 옴)
  alienPickTargetUserId: null,

  // ✅✅ 사망자 목록 (userId 문자열)
  deadUserIds: [],

  isConnected: false,
  isConnecting: false,
  error: null,

  messages: [],

  // ==========================
  // Actions
  // ==========================
  setRoomInfo: (partial) => {
    set((state) => ({
      roomInfo: {
        ...state.roomInfo,
        ...(partial ?? {}),
      },
    }))
  },

  updateRoomStatus: (data) => {
    set({
      roomInfo: {
        hostId: data.hostId,
        title: data.title,
        currentUsers: data.currentUsers,
        maxUsers: data.maxUsers,
        status: data.status,
      },
      userList: data.userList || [],
    })
  },

  // ✅ GAME_START(개인) → role 저장 + stage=role
  setGameStarted: (data) => {
    const role = data?.role ?? null
    const another = data?.another || null

    sessionStorage.setItem('role', role ?? '')
    sessionStorage.setItem('stage', 'role')

    set({
      isGameStarted: true,
      myRole: role,
      anotherAlien: another,
      currentStage: 'role',

      isIntroRoleShowing: true,
      pendingStage: null,

      alienPickTargetUserId: null,

      // ✅ 게임 시작 시 사망자 초기화
      deadUserIds: [],

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,

      gameOverWinnerTeam: null,
      gameOverUserList: [],
    })
  },

  setStage: (stage) => {
    const next = String(stage ?? '').trim()
    if (!STAGES.includes(next)) return
    sessionStorage.setItem('stage', next)
    set({ currentStage: next })
  },

  setPhaseSeconds: (sec) => {
    const n = Number(sec)
    if (!Number.isFinite(n)) return
    set({ phaseSeconds: Math.max(1, Math.floor(n)) })
  },

  setTimerEndMs: (ms) => {
    const n = Number(ms)
    if (!Number.isFinite(n)) return
    set({ timerEndMs: n })
  },

  // ⭐ 턴 수 설정
  setCurrentTurn: (turn) => {
    const n = Number(turn)
    if (!Number.isFinite(n) || n < 1) return
    set({ currentTurn: Math.floor(n) })
    sessionStorage.setItem('currentTurn', String(Math.floor(n)))
  },

  setPendingStage: (stage) => {
    const next = String(stage ?? '').trim()
    if (!STAGES.includes(next)) return
    set({ pendingStage: next })
  },

  finishIntroRole: () =>
    set({
      isIntroRoleShowing: false,
      pendingStage: null,
    }),

  // ✅✅ 사망자 등록(중복 방지)
  markDeadUser: (userId) => {
    const uid = String(userId ?? '').trim()
    if (!uid) return
    set((state) => {
      const prev = Array.isArray(state.deadUserIds) ? state.deadUserIds : []
      if (prev.includes(uid)) return {}
      return { deadUserIds: [...prev, uid] }
    })
  },

  // ✅✅ 사망자 초기화
  clearDeadUsers: () => set({ deadUserIds: [] }),

  // ✅ PLAYER_DEATH(PIRATEKILL)
  startPirateResult: ({ targetUserId, targetName }) => {
    const tid = String(targetUserId ?? '').trim()
    const tname = String(targetName ?? '').trim() || '누군가'

    set({
      pirateTargetUserId: tid || null,
      pirateTargetName: tname,
      currentStage: 'pirate',
    })
  },

  completePirateResult: () => {
    const s = get()
    const next = s.pendingStage || 'night'

    set({
      currentStage: next,
      pendingStage: null,
      pirateTargetUserId: null,
      pirateTargetName: null,
    })
  },
  // ✅ AI 판결 결과 설정/초기화
  setJudgeResult: (result) => set({ judgeResult: result }),
  
  clearJudgeResult: () => set({ judgeResult: null }),


  // ✅ 밤 결과
  startNightResult: ({ scenario, reason, userId, userName }) => {
    set({
      nightResultScenario: String(scenario ?? '').trim() || null,
      nightResultReason: reason != null ? String(reason) : null,
      nightResultUserId: userId != null ? String(userId) : null,
      nightResultUserName: String(userName ?? '').trim() || null,
      currentStage: 'result',
    })
  },

  completeNightResult: () => {
    const s = get()
    const next = s.pendingStage || 'morning'

    set({
      currentStage: next,
      pendingStage: null,

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,
    })
  },

  // ✅ GAME_OVER → ending
  startEnding: ({ winnerTeam, userList }) => {
    set({
      gameOverWinnerTeam: String(winnerTeam ?? '').trim() || null,
      gameOverUserList: Array.isArray(userList) ? userList : [],
      currentStage: 'ending',
    })
    sessionStorage.setItem('stage', 'ending')
  },

  // ✅ (핵심) 7초 후 ending 종료 → lobby (게임 상태를 확실히 초기화)
  completeEnding: () => {
    sessionStorage.removeItem('role')
    sessionStorage.setItem('stage', 'lobby')

    set({
      currentStage: 'lobby',
      isGameStarted: false,

      // ✅ 게임 관련 상태 싹 초기화 (morning 튐 방지)
      myRole: null,
      anotherAlien: null,
      isIntroRoleShowing: false,
      pendingStage: null,

      // ✅ 결과/타겟/엔딩 데이터 정리
      pirateTargetUserId: null,
      pirateTargetName: null,

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,

      gameOverWinnerTeam: null,
      gameOverUserList: [],

      alienPickTargetUserId: null,

      // ✅ 사망자 초기화
      deadUserIds: [],

      judgeResult: null,
    })
  },

  setAlienPickTarget: (targetUserId) => {
    const tid = String(targetUserId ?? '').trim()
    set({ alienPickTargetUserId: tid || null })
  },

  clearAlienPickTarget: () => set({ alienPickTargetUserId: null }),

  addChatMessage: (message) => {
    set((state) => ({
      messages: [...state.messages.slice(-99), message],
    }))
  },

  setMyUserId: (userId) => {
    if (userId) sessionStorage.setItem('userId', userId)
    set({ myUserId: userId })
  },

  setConnecting: () => set({ isConnecting: true, error: null }),
  setConnected: () => set({ isConnected: true, isConnecting: false }),
  setDisconnected: () => set({ isConnected: false, isConnecting: false }),
  setError: (error) => set({ error, isConnecting: false }),

  restoreFromSession: () => {
    const userId = sessionStorage.getItem('userId')
    const role = sessionStorage.getItem('role') || null
    const stage = sessionStorage.getItem('stage') || 'lobby'
    const turn = sessionStorage.getItem('currentTurn')

    set({
      myUserId: userId || null,
      myRole: role,
      currentStage: STAGES.includes(stage) ? stage : 'lobby',
      currentTurn: turn ? parseInt(turn, 10) : 1,
      isGameStarted: Boolean(role),

      isIntroRoleShowing: false,
      pendingStage: null,

      pirateTargetUserId: null,
      pirateTargetName: null,

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,

      gameOverWinnerTeam: null,
      gameOverUserList: [],

      alienPickTargetUserId: null,

      // ✅ 새로고침 시엔 서버 이벤트로 다시 채우는 게 안전 → 일단 초기화
      deadUserIds: [],

      judgeResult: null,
    })
  },

  resetLobby: () => {
    sessionStorage.removeItem('role')
    sessionStorage.removeItem('stage')
    sessionStorage.removeItem('currentTurn')
    sessionStorage.setItem('stage', 'lobby')

    set({
      roomInfo: { hostId: null, title: '', currentUsers: 0, maxUsers: 8, status: 'WAITING' },
      userList: [],
      myRole: null,
      anotherAlien: null,
      isGameStarted: false,
      currentStage: 'lobby',
      currentTurn: 1,

      phaseSeconds: 60,
      timerEndMs: null,
      isIntroRoleShowing: false,
      pendingStage: null,

      pirateTargetUserId: null,
      pirateTargetName: null,

      nightResultScenario: null,
      nightResultReason: null,
      nightResultUserId: null,
      nightResultUserName: null,

      gameOverWinnerTeam: null,
      gameOverUserList: [],

      alienPickTargetUserId: null,

      // ✅ 사망자 초기화
      deadUserIds: [],

      judgeResult: null,

      isConnected: false,
      isConnecting: false,
      messages: [],
      error: null,
    })
  },
})
