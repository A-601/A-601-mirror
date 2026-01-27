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

  // ✅ GAME_PHASE duration(ms) → Timer seconds
  phaseSeconds: 60,

  // ✅ Roll 인트로(5초) 게이트용
  isIntroRoleShowing: false,
  pendingStage: null, // intro 중 들어온 다음 stage 저장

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

    // (선택) 새로고침 복원 원하면 남김
    sessionStorage.setItem('role', role ?? '')
    sessionStorage.setItem('stage', 'role')

    set({
      isGameStarted: true,
      myRole: role,
      anotherAlien: another,
      currentStage: 'role',

      // ✅ 게임 시작 시 인트로 게이트 ON
      isIntroRoleShowing: true,
      pendingStage: null,
    })
  },

  // ✅ stage 변경: lobbySlice의 currentStage만 바꿈
  setStage: (stage) => {
    const next = String(stage ?? '').trim()
    if (!STAGES.includes(next)) return

    // (선택) 새로고침 복원 원하면 남김
    sessionStorage.setItem('stage', next)

    set({ currentStage: next })
  },

  // ✅ duration(ms) → Timer seconds
  setPhaseSeconds: (sec) => {
    const n = Number(sec)
    if (!Number.isFinite(n)) return
    set({ phaseSeconds: Math.max(1, Math.floor(n)) })
  },

  // ✅ 인트로 중 들어온 다음 stage 저장
  setPendingStage: (stage) => {
    const next = String(stage ?? '').trim()
    if (!STAGES.includes(next)) return
    set({ pendingStage: next })
  },

  // ✅ 인트로 종료 처리 (5초 후 game.service에서 호출)
  finishIntroRole: () =>
    set({
      isIntroRoleShowing: false,
      pendingStage: null,
    }),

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

  // (선택) 새로고침 복원
  restoreFromSession: () => {
    const userId = sessionStorage.getItem('userId')
    const role = sessionStorage.getItem('role') || null
    const stage = sessionStorage.getItem('stage') || 'lobby'

    set({
      myUserId: userId || null,
      myRole: role,
      currentStage: STAGES.includes(stage) ? stage : 'lobby',
      isGameStarted: Boolean(role),

      // ✅ 새로고침 시 인트로는 기본 OFF (원하면 stage==='role'일 때 ON으로 바꿀 수도 있음)
      isIntroRoleShowing: false,
      pendingStage: null,
    })
  },

  resetLobby: () => {
    sessionStorage.removeItem('role')
    sessionStorage.removeItem('stage')
    sessionStorage.setItem('stage', 'lobby')

    set({
      roomInfo: { hostId: null, title: '', currentUsers: 0, maxUsers: 8, status: 'WAITING' },
      userList: [],
      myRole: null,
      anotherAlien: null,
      isGameStarted: false,
      currentStage: 'lobby',

      // ✅ 추가 상태 초기화
      phaseSeconds: 60,
      isIntroRoleShowing: false,
      pendingStage: null,

      isConnected: false,
      isConnecting: false,
      messages: [],
      error: null,
    })
  },
})
