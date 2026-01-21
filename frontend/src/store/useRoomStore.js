// src/stores/useRoomStore.js
import { create } from 'zustand'

export const useRoomStore = create((set) => ({
    roomId: '',
    liveKitUrl: '',
    token: '',
    setJoinInfo: ({ roomId, liveKitUrl, token }) =>
        set({
        roomId: roomId ?? '',
        liveKitUrl: liveKitUrl ?? '',
        token: token ?? '',
        }),
    clearJoinInfo: () => set({ roomId: '', liveKitUrl: '', token: '' }),
}))
