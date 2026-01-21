// src/hooks/lobby/lobbyManager.js
import { roomService } from '../../api/services/room.service'
import { useRoomStore } from '../../store'

export const lobbyManager = {
    async fetchRoomInfo() {
        const { roomId } = useRoomStore.getState()
        if (!roomId) throw new Error('roomId가 없습니다.')

        const data = await roomService.fetchRoomInfo(roomId)

        return {
            title: data.title,
            maxUsers: data.maxUsers,
            isPrivate: data.isPrivate,
            pin: data.pin ?? '',
        }
    },

    async updateRoom(payload) {
        const data = await roomService.updateRoom(payload)
        return data
    },
}
