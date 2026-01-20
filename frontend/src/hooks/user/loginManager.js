import { useState } from "react"
import { useNavigate } from 'react-router-dom'
import { authService } from "../../api/services/auth.service"

export const useLoginManager=()=> {
    const [user,setUser]=useState(null)
    const [isLoading, setIsLoading]=useState(false)
    const navigate= useNavigate()

    const login=async (credentials) => {
        setIsLoading(true)
        try {
            //api 호출
            const response=await authService.login(credentials)
            //accessToken 저장
            sessionStorage.setItem('access_token', response.accessToken)
            //refreshToken 저장
            sessionStorage.setItem('refresh_token', response.refreshToken)
            //사용자Id 저장
            setUser({ id: response.id })
            //메인으로 이동
            navigate('/main')

            return response

        }
        catch (error){
            console.error('로그인 실패:',error)
            throw error
        } finally{
            setIsLoading(false)
        }
    }

    const googleLogin = async(credential)=> {
        setIsLoading(true)
        try{
            const response=await authService.googleLogin(credential)
            sessionStorage.setItem('access_token', response.accessToken)
            sessionStorage.setItem('refresh_token', response.refreshToken)
            setUser({id: response.id})
            navigate('/main')
            return response
        }
        catch(error){
            console.error('구글 로그인 실패:', error)
            throw error
        }finally{
            setIsLoading(false)
        }

    }

    const logout=async ()=>{
        try{
            await authService.logout()
            sessionStorage.removeItem('access_token')
            sessionStorage.removeItem('refresh_token')
            setUser(null)
            navigate('/login')
        } catch(error){
            console.error('로그아웃 실패:',error)
        }
    }
    return {login,googleLogin, logout, user,isLoading}
}