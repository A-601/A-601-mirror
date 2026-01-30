// src/store/index.js
import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";

import { createInGameSlice } from "./slices/inGameSlice";
import { createLobbySlice } from "./slices/lobbySlice";
import { createRoomSlice } from "./slices/roomSlice";

export const useStore = create(
  devtools(
    persist(
      (...a) => ({
        ...createRoomSlice(...a),
        ...createLobbySlice(...a),
        ...createInGameSlice(...a),
      }),
      {
        name: "AppStore",
        storage: createJSONStorage(() => sessionStorage),
        // 새로고침 복구에 필요한 최소만 저장
        partialize: (state) => ({
          roomId: state.roomId,
          liveKitUrl: state.liveKitUrl,
          token: state.token,
          joinPassword: state.joinPassword,
        }),
      },
    ),
    // {
    //   name: "AppStore",
    //   enabled: import.meta.env.DEV,
    // },
  ),
);

export const useRoomStore = useStore;
export const useLobbyStore = useStore;
export const useAppStore = useStore;

// ✅ 개발 환경에서 콘솔 테스트용
// if (import.meta.env.DEV) {
//   window.appStore = useStore
// }
