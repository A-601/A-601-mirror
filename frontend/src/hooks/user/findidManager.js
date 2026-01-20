// src/hooks/user/findidManager.js
import { userService } from '../../api/services/user.service'

const normalize = (v) => (v ?? '').trim()

const mapFindIdErrorMessage = (status) => {
    switch (status) {
        case 400:
        return '입력값이 올바르지 않습니다. (필수값/형식 확인)'
        case 401:
        return '인증 정보가 누락되었거나 만료되었습니다.'
        case 403:
        return '요청 권한이 없습니다.'
        case 404:
        return '아이디 찾기 API 경로를 찾을 수 없습니다.'
        case 500:
        return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
        default:
        return '아이디 찾기에 실패했습니다.'
    }
}

export const findidManager = {
    async sendEmailCode(email) {
                const bodyEmail = normalize(email)
    
                try {
                const res = await userService.sendSignupEmailCode({
                    email: bodyEmail,
                    purpose: 'FIND_ID',
                })
                const ok = res?.status === 200 || res?.status === 201
                if (!ok) throw new Error('Unexpected status')
    
                const apiSuccess = Boolean(res?.data?.isSuccess)
                if (!apiSuccess) throw new Error(res?.data?.message || 'Send code failed')
    
                return true
                } catch (err) {
                const status = err?.response?.status
                const serverMsg = err?.response?.data?.message
                const message = serverMsg || mapFindIdErrorMessage(status)
    
                const e = new Error(message)
                e.status = status
                e.raw = err
                throw e
                }
            },

    async findLoginIdByCode(payload) {
        const body = {
            email: normalize(payload?.email),
            code: normalize(payload?.code),
        }

        try {
        const res = await userService.findLoginId(body)

        const ok = res?.status === 200 || res?.status === 201
        if (!ok) throw new Error('Unexpected status')

        const apiSuccess = Boolean(res?.data?.isSuccess)
        if (!apiSuccess) throw new Error(res?.data?.message || 'Find ID failed')

        const loginId = res?.data?.result?.login_id
        if (loginId === undefined || loginId === null) {
            throw new Error('서버 응답에 login_id가 없습니다.')
        }

        return String(loginId)
        } catch (err) {
        const status = err?.response?.status
        const serverMsg = err?.response?.data?.message
        const message = serverMsg || mapFindIdErrorMessage(status)

        const e = new Error(message)
        e.status = status
        e.raw = err
        throw e
        }
    },
}
