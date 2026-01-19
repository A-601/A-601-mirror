//user관련

import api from '../axios' 
import { ENDPOINTS } from '../axios/endpoints'

export const userService = {

    async checkUserIdDuplicate(loginId) {
        const value = (loginId ?? '').trim()
        try {
            const res = await api.post(ENDPOINTS.USER.DUPLICATE.CHECK_ID, {
                login_id: value,
            })
            
            const isAvailable = Boolean(res?.data?.result?.isAvailable)
            return !isAvailable
        } catch (err) {
            const status = err?.response?.status
            if (status === 409) return true
            throw err
        }
    },

    async checkUserEmailDuplicate(loginEmail) {
        const value = (loginEmail ?? '').trim()
        try {
            const res = await api.post(ENDPOINTS.USER.DUPLICATE.CHECK_EMAIL, {
                email: value,
            })
            
            const isAvailable = Boolean(res?.data?.result?.isAvailable)
            return !isAvailable
        } catch (err) {
            const status = err?.response?.status
            if (status === 409) return true
            throw err
        }
    },

    async checkUserNicknameDuplicate(loginNickname) {
        const value = (loginNickname ?? '').trim()
        try {
            const res = await api.post(ENDPOINTS.USER.DUPLICATE.CHECK_NICKNAME, {
                nickname: value,
            })
            
            const isAvailable = Boolean(res?.data?.result?.isAvailable)
            return !isAvailable
        } catch (err) {
            const status = err?.response?.status
            if (status === 409) return true
            throw err
        }
    },

    async signup({ login_id, email, password, nickname }) {
        return api.post(ENDPOINTS.USER.USER.SIGNUP, {
        login_id,
        email,
        password,
        nickname,
        })
    },
    
}
