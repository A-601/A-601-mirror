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

  // ✅ PLAYER_DEATH(PIRATEKILL) 수신 시 호출
  startPirateResult: ({ targetUserId, targetName }) => {
    const tid = String(targetUserId ?? '').trim()
    const tname = String(targetName ?? '').trim() || '누군가'

    set({
      pirateTargetUserId: tid || null,
      pirateTargetName: tname,
      currentStage: 'pirate',
    })
  },

  // ✅ 10초 후 game.service.js에서 호출됨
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

      isConnected: false,
      isConnecting: false,
      messages: [],
      error: null,
    })
  },
})
