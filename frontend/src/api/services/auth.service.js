// 인증 관련

import { ENDPOINTS } from "../axios/endpoints"
import api from '../axios';

export const authService={

    async login(credential){
        const res= await api.post(ENDPOINTS.USER.AUTH.LOGIN, {
            login_id: credential.loginId,
            password: credential.password,
        })

        if(!res.data.isSuccess){
            throw new Error(res.data.message || '로그인 실패')
        }

        return res.data.result
    },

    async googleLogin(credential){
        const res=await api.post(ENDPOINTS.USER.AUTH.SOCIAL_LOGIN, {
            credentials: credential,
        })

        if(!res.data.isSuccess){
            throw new Error(res.data.message|| '소셜 로그인 실패')
        }

        return res.data.result

    },

    async guestLogin(){
        const res=await api.post(ENDPOINTS.TOKEN.TOKEN.GUESTLOGIN)

        if(!res.data.isSuccess){
            throw new Error(res.data.message|| '게스트 로그인 실패')
        }

        return res.data.result
    },

    async logout(){
        await api.post(ENDPOINTS.USER.AUTH.LOGOUT)
    },

    async refreshToken(refreshToken){
        const res=await api.post(ENDPOINTS.TOKEN.TOKEN.REFRESHTOKEN,{
            refresh_token: refreshToken,
        })

        if (!res.data.isSuccess) {
      throw new Error(res.data.message || '토큰 갱신 실패')
    }

    return res.data.result
    },
    
}