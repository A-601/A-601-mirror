import api from '@/api/axios' // 위에서 export한 default (setupInterceptors 적용된 것)
import { ENDPOINTS } from '@/api/axios/endpoint'

export const userService = {
  /**
   * 아이디 중복 확인
   * @returns {Promise<boolean>} duplicate이면 true, 사용 가능이면 false
   */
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
}
