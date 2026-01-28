// src/hooks/user/signupManager.js
import { userService } from '../../api/services/user.service'

const normalize = (v) => (v ?? '').trim()

const mapSignupErrorMessage = (status) => {
    switch (status) {
        case 400:
        return '입력값이 올바르지 않습니다. (필수값/형식 확인)'
        case 401:
        return '인증 정보가 누락되었거나 만료되었습니다.'
        case 403:
        return '요청 권한이 없습니다.'
        case 404:
        return '회원가입 API 경로를 찾을 수 없습니다.'
        case 409:
        return '중복 정보가 있거나, 이메일 인증이 완료되지 않았습니다.'
        case 500:
        return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
        default:
        return '회원가입에 실패했습니다.'
    }
    }

    export const signupManager = {
        async sendEmailCode(email) {
            const bodyEmail = normalize(email)
            try {
                // console.log("a");
            const res = await userService.sendSignupEmailCode({
                    email: bodyEmail,
                    purpose: 'SIGNUP',
                    })
            // console.log(res);
            const ok = res?.status === 200 || res?.status === 201
            if (!ok) throw new Error('Unexpected status')

    
            const apiSuccess = res?.data?.isSuccess === true || res?.data?.isSuccess === 'true'
            if (!apiSuccess) throw new Error(res?.data?.message || 'Send code failed')


            return true
            } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message
            const message = serverMsg || mapSignupErrorMessage(status)

            const e = new Error(message)
            e.status = status
            e.raw = err
            throw e
            }
        },

        async verifyEmailCode(email, code) {
            const bodyEmail = normalize(email)
            const bodyCode = normalize(code)

            try {
            const res = await userService.verifySignupEmailCode(bodyEmail, bodyCode)
            const ok = res?.status === 200 || res?.status === 201
            if (!ok) throw new Error('Unexpected status')

            const apiSuccess = Boolean(res?.data?.isSuccess)
            if (!apiSuccess) throw new Error(res?.data?.message || 'Verify code failed')

            return true
            } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message

            const message =
                serverMsg ||
                (status === 400 || status === 401 || status === 409
                ? '인증코드가 틀립니다.'
                : mapSignupErrorMessage(status))

            const e = new Error(message)
            e.status = status
            e.raw = err
            throw e
            }
        },

    async signup(payload) {
        const body = {
        login_id: normalize(payload?.login_id),
        email: normalize(payload?.email),
        password: payload?.password ?? '',
        nickname: normalize(payload?.nickname),
        }

        try {
        const res = await userService.signup(body)

        const ok = res?.status === 200 || res?.status === 201
        if (!ok) throw new Error('Unexpected status')

        const apiSuccess = Boolean(res?.data?.isSuccess)
        if (!apiSuccess) {
            throw new Error(res?.data?.message || 'Signup failed')
        }

        return res?.data?.result
        } catch (err) {
        const status = err?.response?.status
        const serverMsg = err?.response?.data?.message
        const message = serverMsg || mapSignupErrorMessage(status)

        const e = new Error(message)
        e.status = status
        e.raw = err
        throw e
        }
    },
}
