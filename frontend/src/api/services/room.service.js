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
        
        const data = res?.data
        const roomId = data?.roomId
        if (!roomId) {
            console.error('createRoom unexpected response:', data)
            throw new Error('방 생성 응답에 roomId가 없습니다.')
        }

        return data 
    },

    async searchRoomList(title, page = 1) {
        const p = Number(page) || 1
        const keyword = String(title ?? '').trim()

        // title은 명세상 필수. 빈 값이면 목록 API로 돌리는 게 UX상 자연스러움.
        if (!keyword) {
        return await this.fetchRoomList(p)
        }
        const res = await api.get(ENDPOINTS.ROOM.SEARCHROOM, {
            params: { title: keyword, page: p },
        })
        return res.data 
    },

    async checkCanJoin(roomId) {
        const id = String(roomId ?? '').trim()
        if (!id) throw new Error('roomId가 비어있습니다.')

        const res = await api.get(`${ENDPOINTS.ROOM.CHECK_JOIN}/${id}`)
        return res.data
    },

    async joinRoom({ roomId, password }) {
        const id = String(roomId ?? '').trim()
        if (!id) throw new Error('roomId가 비어있습니다.')

        const body = {
        roomId: id,
        password: String(password ?? ''),
        }

        const res = await api.post(`${ENDPOINTS.ROOM.JOIN_ROOM}/${id}`, body)
        return res.data
    },

    // room.service.js
    async fetchRoomInfo(roomId, password) {
        const id = String(roomId ?? '').trim()
        if (!id) throw new Error('roomId가 비어있습니다.')

        const pw = String(password ?? '').trim()

        // 비공개방이면 password를 함께 보냄 (query param)
        const res = await api.get(`${ENDPOINTS.ROOM.GETINFO}/${id}`, {
            params: pw ? { password: pw } : undefined,
        })
        return res.data
    },


    async checkTitleDuplicate(title) {
        const t = String(title ?? '').trim()
        if (!t) throw new Error('방 제목(title)이 비어있습니다.')

        const res = await api.post(ENDPOINTS.ROOM.CHECK_TITLE_DUPLICATE, { title: t })
        return res.data
        },

        async updateRoom(payload) {
        const title = String(payload?.title ?? '').trim()
        const maxUsers = Number.parseInt(String(payload?.maxUsers ?? ''), 10)
        const isPrivate = Boolean(payload?.isPrivate)
        const pin = String(payload?.pin ?? '').trim()

        if (!title) throw new Error('방 제목(title)은 필수입니다.')
        if (!Number.isInteger(maxUsers)) throw new Error('방 정원(maxUsers)은 정수여야 합니다.')
        if (![6, 8].includes(maxUsers)) throw new Error('방 정원(maxUsers)은 6 또는 8만 가능합니다.')
        if (isPrivate && !pin) throw new Error('비공개 방은 PIN이 필요합니다.')

        const body = isPrivate
        ? { title, maxUsers, isPrivate, pin }
        : { title, maxUsers, isPrivate, pin: '' } 

        const res = await api.patch(ENDPOINTS.ROOM.ROOMS, body)
        return res.data
    },
}
