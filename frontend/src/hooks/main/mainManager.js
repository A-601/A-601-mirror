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
            const res = await roomService.createRoom(payload)
            return res
        } catch (err) {
            throw new Error(err?.message || '방 생성 중 오류가 발생했습니다.')
        }
    },

    async searchRoomList(title, page = 1) {
        try {
            return await roomService.searchRoomList(title, page)
        } catch (err) {
            throw new Error(err?.message || '방 검색 중 오류가 발생했습니다.')
        }
    },

    async checkCanJoin(roomId) {
        try {
            return await roomService.checkCanJoin(roomId)
        } catch (err) {
            throw new Error(err?.message || '방 참가 가능 여부 확인 실패')
        }
    },

    async joinRoom(payload) {
        try {
            return await roomService.joinRoom(payload)
        } catch (err) {
            throw new Error(err?.message || '방 참가 요청 실패')
        }
    },

    async checkRoomTitleDuplicate(title) {
        const data = await roomService.checkTitleDuplicate(title)
        return Boolean(data?.isDuplicate)
    },
}
