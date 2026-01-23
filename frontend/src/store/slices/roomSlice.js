// src/stores/slices/roomSlice.js

const initialRoomState = {
    roomId: '',
    liveKitUrl: '',
    token: '',
    joinPassword: '',
}


export const createRoomSlice = (set, get) => ({
    ...initialRoomState,

    setJoinInfo: ({ roomId, liveKitUrl, token, joinPassword } = {}) =>
        set(
        {
            roomId: roomId ?? '',
            liveKitUrl: liveKitUrl ?? '',
            token: token ?? '',
            joinPassword: joinPassword ?? '',
        },
        false,
        'room/setJoinInfo'
        ),

    setJoinPassword: (pin) => set({ joinPassword: String(pin ?? '') }),

    clearJoinInfo: () =>
        set(
        { ...initialRoomState },
        false,
        'room/clearJoinInfo'
        ),
})
