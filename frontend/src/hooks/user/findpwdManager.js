// src/hooks/user/findpwdManager.js
import { userService } from '../../api/services/user.service'

const normalize = (v) => (v ?? '').trim()

const mapFindPwdErrorMessage = (status) => {
    switch (status) {
        case 400:
        return '입력값이 올바르지 않습니다. (필수값/형식 확인)'
        case 401:
        return '인증 정보가 누락되었거나 만료되었습니다.'
        case 403:
        return '요청 권한이 없습니다.'
        case 404:
        return 'API 경로를 찾을 수 없습니다.'
        case 500:
        return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
        default:
        return '요청에 실패했습니다.'
    }
    }

    export const findpwdManager = {

        async sendResetCode(payload) {
            const body = {
            login_id: normalize(payload?.login_id),
            email: normalize(payload?.email),
            }

            try {
            const res = await userService.sendPasswordResetCode(body.login_id, body.email)
            const ok = res?.status === 200 || res?.status === 201
            if (!ok) throw new Error('Unexpected status')

            const apiSuccess = Boolean(res?.data?.isSuccess)
            if (!apiSuccess) throw new Error(res?.data?.message || 'Send reset code failed')

            return true
            } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message
            const message = serverMsg || mapFindPwdErrorMessage(status)

            const e = new Error(message)
            e.status = status
            e.raw = err
            throw e
            }
        },

        async verifyResetCode(payload) {
            const body = {
            login_id: normalize(payload?.login_id),
            email: normalize(payload?.email),
            code: normalize(payload?.code),
            }

            try {
            const res = await userService.verifyPasswordResetCode(body.login_id, body.email, body.code)
            const ok = res?.status === 200 || res?.status === 201
            if (!ok) throw new Error('Unexpected status')

            const apiSuccess = Boolean(res?.data?.isSuccess)
            if (!apiSuccess) throw new Error(res?.data?.message || 'Verify reset code failed')

            const resetToken = res?.data?.result?.reset_token
            if (!resetToken) throw new Error('서버 응답에 reset_token이 없습니다.')

            return resetToken
            } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message

            const message = serverMsg || mapFindPwdErrorMessage(status)

            const e = new Error(message)
            e.status = status
            e.raw = err
            throw e
            }
        },

        async resetPassword(payload) {
            const body = {
            reset_token: normalize(payload?.reset_token),
            new_password: payload?.new_password ?? '',
            }

            try {
            const res = await userService.resetPassword(body.reset_token, body.new_password)
            // console.log(res)
            const ok = res?.status === 200 || res?.status === 201
            if (!ok) throw new Error('Unexpected status')

            const apiSuccess = Boolean(res?.data?.isSuccess)
            if (!apiSuccess) throw new Error(res?.data?.message || 'Reset password failed')

            return true
            } catch (err) {
            const status = err?.response?.status
            const serverMsg = err?.response?.data?.message
            const message = serverMsg || mapFindPwdErrorMessage(status)

            const e = new Error(message)
            e.status = status
            e.raw = err
            throw e
            }
        },
}
