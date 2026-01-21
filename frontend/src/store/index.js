// stores/index.js

/**
 * Store Export
 * - 통합 스토어를 다른 파일에서 쉽게 import
 */
export { useAppStore } from './useAppStore';

// 개별 Slice도 필요시 export

// export { createRoomSlice } from './slices/roomSlice';
// export { createLobbySlice } from './slices/lobbySlice';
// export { createGameSlice } from './slices/gameSlice';
// export { createUserSlice } from './slices/userSlice';


// 별칭으로 export 추가(lobby.service.js에서 사용) - 혜진.1.21
export { useAppStore as useLobbyStore } from './useAppStore';