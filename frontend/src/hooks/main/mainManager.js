// src/hooks/main/mainManagers.js
import { roomService } from '../../api/services/room.service'

export const mainManagers = {
    async getRoomList(page = 1) {
        try {
            return await roomService.fetchRoomList(page)
        } catch (err) {
            throw new Error(err?.message || '방 목록 조회 중 오류가 발생했습니다.')
        }
    },

    async createRoom(payload) {
        try {
            return await roomService.createRoom(payload)
        } catch (err) {
            throw new Error(err?.message || '방 생성 중 오류가 발생했습니다.')
        }
    },
}
