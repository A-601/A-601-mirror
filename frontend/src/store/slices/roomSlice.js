// src/stores/slices/roomSlice.js

const initialRoomState = {
    roomId: '',
    liveKitUrl: '',
    token: '',
}


export const createRoomSlice = (set, get) => ({
    ...initialRoomState,

    setJoinInfo: ({ roomId, liveKitUrl, token } = {}) =>
        set(
        {
            roomId: roomId ?? '',
            liveKitUrl: liveKitUrl ?? '',
            token: token ?? '',
        },
        false,
        'room/setJoinInfo'
        ),

    clearJoinInfo: () =>
        set(
        { ...initialRoomState },
        false,
        'room/clearJoinInfo'
        ),
})
