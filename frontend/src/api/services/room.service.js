import api from '../axios'
import { ENDPOINTS } from '../axios/endpoints'

export const roomService = {
    async fetchRoomList(page = 1) {
        const p = Number(page) || 1

        const res = await api.get(ENDPOINTS.ROOM.ROOMLIST, {
        params: { page: p }, 
        })
        return res.data
    },

    async createRoom(payload) {
        const title = String(payload?.title ?? '').trim()
        const maxUsers = Number.parseInt(String(payload?.maxUsers ?? ''), 10)
        const isPrivate = Boolean(payload?.isPrivate)
        const pin = String(payload?.pin ?? '').trim()

        if (!title) throw new Error('방 이름을 입력해주세요.')
        if (![6, 8].includes(maxUsers)) throw new Error('방 인원은 6 또는 8만 가능합니다.')
        if (isPrivate && !pin) throw new Error('비공개 방은 PIN이 필요합니다.')

        const body = isPrivate
            ? { title, maxUsers, isPrivate, pin }     
            : { title, maxUsers, isPrivate }         

        const res = await api.post(ENDPOINTS.ROOM.MAKEROOM, body)

        if (!res?.data?.isSuccess) {
            throw new Error(res?.data?.message || '방 생성 실패')
        }
        return res.data.result
    },
}
