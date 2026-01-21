// src/stores/useRoomStore.js
import { create } from 'zustand'

export const useRoomStore = create((set, get) => ({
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

    //========= LiveKit 연결 상태 =============
    room: null,
    setRoom: (room) => set({ room }),

    participants: new Map(),
    setParticipants: (participants) => set({ participants }),
    
    addParticipant: (loginId, participant) => set((state) => {
        const newMap = new Map(state.participants);
        newMap.set(loginId, participant);
        return { participants: newMap };
    }),
    
    removeParticipant: (loginId) => set((state) => {
        const newMap = new Map(state.participants);
        newMap.delete(loginId);
        return { participants: newMap };
    }),

    // =============== 오디오 상태==============
    isAudioEnabled: true,
    setAudioEnabled: (enabled) => set({ isAudioEnabled: enabled }),

    isConnected: false,
    setConnected: (connected) => set({ isConnected: connected }),

    error: null,
    setError: (error) => set({ error }),

    // ============= Cleanup ===============
    cleanup: () => {
        const { room } = get();
        
        if (room) {
            room.disconnect();
        }
        
        set({
            room: null,
            participants: new Map(),
            isAudioEnabled: true,
            isConnected: false,
            error: null,
        });
    },

}))
