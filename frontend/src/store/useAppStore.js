// stores/useAppStore.js
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { createAuthSlice } from './slices/authSlice';
import { createRoomSlice } from './slices/roomSlice';
import { createLobbySlice } from './slices/lobbySlice';
import { createGameSlice } from './slices/gameSlice';
import { createUserSlice } from './slices/userSlice';

/**
 * 통합 Zustand Store
 * - 모든 Slice를 하나로 결합
 * - Redux DevTools 지원
 */
export const useAppStore = create(
  devtools(
    (...a) => ({
      // 모든 슬라이스 병합
      ...createAuthSlice(...a),
      ...createRoomSlice(...a),
      ...createLobbySlice(...a),
      ...createGameSlice(...a),
      ...createUserSlice(...a)
    }),
    {
      name: 'AppStore',
      enabled: import.meta.env.DEV // 개발 환경에서만 활성화
    }
  )
);