// src/hooks/lobby/lobbyManager.js
import { roomService } from '../../api/services/room.service'

export const lobbyManager = {
    async fetchRoomInfo(roomId, password) {
        const data = await roomService.fetchRoomInfo(roomId, password)

        return {
        title: data.title,
        maxUsers: data.maxUsers,
        isPrivate: data.isPrivate,
        pin: data.pin ?? '',
        }
    },

    async checkCanJoin(roomId) {
        return await roomService.checkCanJoin(roomId)
    },

    async updateRoom(payload) {
        return await roomService.updateRoom(payload)
    },
}
