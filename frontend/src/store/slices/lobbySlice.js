// export const createLobbySlice = (set, get) => ({

//   // 방 정보
//   roomInfo: {
//     hostId: null,
//     title: '',
//     currentUsers: 0,
//     maxUsers: 8,
//     status: 'WAITING', // WAITING | FULL | ALLREADY
//   },

//   // 유저 목록
//   userList: [],

//   // 내 정보
//   myUserId: null,
//   myRole: null,
//   anotherAlien: null,

//   // 게임 상태
//   isGameStarted: false,

//   // 연결 상태
//   isConnected: false,
//   isConnecting: false,
//   error: null,

//   // 채팅 메시지
//   messages: [],


//   // ========== 액션 ==========

//   setRoomInfo: (partial) => {
//     set((state) => ({
//       roomInfo: {
//         ...state.roomInfo,
//         ...(partial ?? {}),
//       },
//     }))
//   },

//   // GAME_STATUS 메시지 처리
//   updateRoomStatus: (data) => {
//     console.log('🔄 updateRoomStatus:', data)
//     set({
//       roomInfo: {
//         hostId: data.hostId,
//         title: data.title,
//         currentUsers: data.currentUsers,
//         maxUsers: data.maxUsers,
//         status: data.status,
//       },
//       userList: data.userList || [],
//     })
//   },

//   // GAME_START 메시지 처리
//   setGameStarted: (data) => {
//     console.log('🎮 setGameStarted:', data)
//     set({
//       isGameStarted: true,
//       myRole: data.role,
//       anotherAlien: data.another || null,
//     })
//   },

//   // 채팅 메시지 추가
//   addChatMessage: (message) => {
//     set((state) => ({
//       messages: [...state.messages.slice(-99), message],
//     }))
//   },

//   // 내 userId 설정
//   setMyUserId: (userId) => set({ myUserId: userId }),

//   // 연결 상태
//   setConnecting: () => set({ isConnecting: true, error: null }),
//   setConnected: () => set({ isConnected: true, isConnecting: false }),
//   setDisconnected: () => set({ isConnected: false, isConnecting: false }),
//   setError: (error) => set({ error, isConnecting: false }),

//   // 초기화 (방 나갈 때)
//   resetLobby: () =>
//     set({
//       roomInfo: { hostId: null, title: '', currentUsers: 0, maxUsers: 8, status: 'WAITING' },
//       userList: [],
//       myRole: null,
//       anotherAlien: null,
//       isGameStarted: false,
//       isConnected: false,
//       isConnecting: false,
//       messages: [],
//       error: null,
//     }),
// })

// src/stores/slices/lobbySlice.js

export const createLobbySlice = (set, get) => ({
  // ========== 상태 ==========

  // 방 정보
  roomInfo: {
    hostId: null,
    title: '',
    currentUsers: 0,
    maxUsers: 8,
    status: 'WAITING', // WAITING | FULL | ALLREADY
  },

  // 유저 목록
  userList: [],

  // 내 정보
  myUserId: null,
  myRole: null,
  anotherAlien: null,

  // 게임 상태
  isGameStarted: false,
  currentStage: 'lobby', // ⭐ 추가: 'lobby' | 'role' | 'morning'

  // 연결 상태
  isConnected: false,
  isConnecting: false,
  error: null,

  // 채팅 메시지
  messages: [],

  // ========== 액션 ==========

  setRoomInfo: (partial) => {
    set((state) => ({
      roomInfo: {
        ...state.roomInfo,
        ...(partial ?? {}),
      },
    }))
  },

  // GAME_STATUS 메시지 처리
  updateRoomStatus: (data) => {
    console.log('🔄 updateRoomStatus:', data)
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

  // GAME_START 메시지 처리 (⭐ sessionStorage 동기화 추가)
  setGameStarted: (data) => {
    console.log('🎮 setGameStarted:', data)
    
    const role = data.role
    const another = data.another || null

    // ⭐ sessionStorage 동기화
    sessionStorage.setItem('role', role)
    sessionStorage.setItem('stage', 'role') // 역할 공개 단계로 전환
    
    set({
      isGameStarted: true,
      myRole: role,
      anotherAlien: another,
      currentStage: 'role',
    })
  },

  // ⭐ 단계(stage) 변경
  setStage: (stage) => {
    console.log('🎬 단계 변경:', stage)
    sessionStorage.setItem('stage', stage)
    set({ currentStage: stage })
  },

  // 채팅 메시지 추가
  addChatMessage: (message) => {
    set((state) => ({
      messages: [...state.messages.slice(-99), message],
    }))
  },

  // 내 userId 설정 (⭐ sessionStorage 동기화)
  setMyUserId: (userId) => {
    if (userId) {
      sessionStorage.setItem('userId', userId)
    }
    set({ myUserId: userId })
  },

  // 연결 상태
  setConnecting: () => set({ isConnecting: true, error: null }),
  setConnected: () => set({ isConnected: true, isConnecting: false }),
  setDisconnected: () => set({ isConnected: false, isConnecting: false }),
  setError: (error) => set({ error, isConnecting: false }),

  // ⭐ 초기화 시 sessionStorage에서 복원
  restoreFromSession: () => {
    const userId = sessionStorage.getItem('userId')
    const role = sessionStorage.getItem('role')
    const stage = sessionStorage.getItem('stage')

    console.log('🔄 sessionStorage 복원:', { userId, role, stage })

    set({
      myUserId: userId || null,
      myRole: role || null,
      currentStage: stage || 'lobby',
      isGameStarted: Boolean(role), // 역할이 있으면 게임 시작된 것
    })
  },

  // 초기화 (방 나갈 때)
  resetLobby: () => {
    // ⭐ sessionStorage도 같이 초기화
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
      isConnected: false,
      isConnecting: false,
      messages: [],
      error: null,
    })
  },
})