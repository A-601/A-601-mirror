// src/store/slices/roomSlice.js
export const createRoomSlice = (set) => ({
    roomId: '',
    liveKitUrl: '',
    token: '',

    setJoinInfo: ({ roomId, liveKitUrl, token }) =>
        set({
        roomId: roomId ?? '',
        liveKitUrl: liveKitUrl ?? '',
        token: token ?? '',
        }),

    clearJoinInfo: () =>
        set({
        roomId: '',
        liveKitUrl: '',
        token: '',
        }),
})
