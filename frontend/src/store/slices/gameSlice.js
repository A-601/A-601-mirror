//import Zustand// stores/slices/gameSlice.js

/**
 * 게임 상태 관리
 * - 게임 진행 상태
 * - 페이즈 관리
 * - 플레이어 역할
 */
export const createGameSlice = (set, get) => ({
  // 게임 상태
  gameState: null, // 'WAITING' | 'DAY' | 'NIGHT' | 'VOTING' | 'ENDED'
  phase: null, // 'DISCUSSION' | 'DEFENSE' | 'ACTION'
  turn: 0,
  timer: null,

  // 플레이어 정보
  myRole: null,
  alivePlayers: [],
  deadPlayers: [],

  // 게임 로그
  gameLogs: [],

  /**
   * 게임 상태 설정
   */
  setGameState: (gameState) =>
    set({ gameState }, false, 'game/setGameState'),

  /**
   * 페이즈 설정
   */
  setPhase: (phase) =>
    set({ phase }, false, 'game/setPhase'),

  /**
   * 턴 증가
   */
  incrementTurn: () =>
    set(
      (state) => ({ turn: state.turn + 1 }),
      false,
      'game/incrementTurn'
    ),

  /**
   * 타이머 설정
   */
  setTimer: (timer) =>
    set({ timer }, false, 'game/setTimer'),

  /**
   * 내 역할 설정
   */
  setMyRole: (role) =>
    set({ myRole: role }, false, 'game/setMyRole'),

  /**
   * 생존 플레이어 설정
   */
  setAlivePlayers: (players) =>
    set({ alivePlayers: players }, false, 'game/setAlivePlayers'),

  /**
   * 사망 플레이어 추가
   */
  addDeadPlayer: (player) =>
    set(
      (state) => ({
        deadPlayers: [...state.deadPlayers, player],
        alivePlayers: state.alivePlayers.filter((p) => p.userId !== player.userId)
      }),
      false,
      'game/addDeadPlayer'
    ),

  /**
   * 게임 로그 추가
   */
  addGameLog: (log) =>
    set(
      (state) => ({
        gameLogs: [
          ...state.gameLogs,
          {
            ...log,
            timestamp: Date.now()
          }
        ]
      }),
      false,
      'game/addGameLog'
    ),

  /**
   * 게임 초기화
   */
  resetGame: () =>
    set(
      {
        gameState: null,
        phase: null,
        turn: 0,
        timer: null,
        myRole: null,
        alivePlayers: [],
        deadPlayers: [],
        gameLogs: []
      },
      false,
      'game/reset'
    )
});