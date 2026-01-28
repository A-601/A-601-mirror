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
            const raw = res?.data?.result?.available 
            const isAvailable = raw === true || raw === 'true' || raw === 1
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
            const raw = res?.data?.result?.available 
            const isAvailable = raw === true || raw === 'true' || raw === 1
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

    async sendSignupEmailCode({ email, purpose }) {
        const payload = {
            email: (email ?? '').trim(),
            purpose,
        }

        const res = await api.post(
            ENDPOINTS.USER.USER.SEND_EMAIL_CODE,
            payload
        )

        return res
    },


    async verifySignupEmailCode(email, code) {
        const e = (email ?? '').trim()
        const c = (code ?? '').trim()
        return api.post(ENDPOINTS.USER.USER.CHECK_EMAIL_CODE, { email: e, code: c })
    },

    async findLoginId(payload) {
        const body = {
            email: (payload?.email ?? '').trim(),
            code: (payload?.code ?? '').trim(),
        }

        const res = await api.post(ENDPOINTS.USER.USER.FINDID, body)
        return res
    },

    async sendPasswordResetCode(loginId, email) {
        const id = (loginId ?? '').trim()
        const em = (email ?? '').trim()
        return api.post(ENDPOINTS.USER.USER.GET_CHANGEPWD_CODE, {
        login_id: id,
        email: em,
        })
    },
    
    async verifyPasswordResetCode(loginId, email, code) {
        const id = (loginId ?? '').trim()
        const em = (email ?? '').trim()
        const c = (code ?? '').trim()
        return api.post(ENDPOINTS.USER.USER.CHECK_CHANGEPWD_CODE, {
        login_id: id,
        email: em,
        code: c,
        })
    },

    async resetPassword(resetToken, newPassword) {
        const token = (resetToken ?? '').trim()

        const res = await api.patch(ENDPOINTS.USER.USER.CHANGE_PWD, {
            reset_token: token,
            new_password: newPassword ?? '',
        })
        // console.log(res)
        return res
    },

    async getProfile(){
        try{
            const res=await api.get(ENDPOINTS.USER.PROFILE.GET_PROFILE)
            return res?.data?.result
        } catch(err){
            console.error('프로필 조회 실패:', err)
            throw err
        }
    },
    
    async updateProfileImage(profileImageId){
        try{
            const res=await api.patch(ENDPOINTS.USER.PROFILE.UPDATE_PROFILE_IMAGE,{
                profile_image_id: profileImageId,
            })
            return res?.data?.result
        } catch(err){
            console.error('프로필 이미지 변경 실패', err)
            throw err
        }
    },
    async updateNickname(newNickname) {
        try {
            const res = await api.patch(ENDPOINTS.USER.PROFILE.UPDATE_NICKNAME, {
                nickname: (newNickname ?? '').trim(),
            })
            return res?.data?.result
        } catch (err) {
            console.error('닉네임 변경 실패:', err)
            throw err
        }
    },
    
    
    async withdrawUser() {
        try {
            const res = await api.delete(ENDPOINTS.USER.PROFILE.WITHDRAW)
            return res?.data?.result
        } catch (err) {
            console.error('회원 탈퇴 실패:', err)
            throw err
        }
    },
    async changePassword(newPassword) {
    try {
        const res = await api.post(ENDPOINTS.USER.PROFILE.CHANGE_PWD, {
            new_password: newPassword,
        })
        return res?.data
    } catch (err) {
        console.error('비밀번호 변경 실패:', err)
        throw err
    }
},
}
