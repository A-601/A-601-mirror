//Login.jsx
import { useEffect } from 'react'
import UserBackground from '../../components/common/LoginBackground'
import FindPwdForm from '../../components/Login/FindPwdForm'

export default function Login(){
    useEffect(() => {
        const prevBodyOverflow = document.body.style.overflow
        const prevHtmlOverflow = document.documentElement.style.overflow

        // 로그인 페이지에서만 스크롤 막기
        document.body.style.overflow = 'hidden'
        document.documentElement.style.overflow = 'hidden'

        return () => {
        // 페이지 떠날 때 원복
        document.body.style.overflow = prevBodyOverflow
        document.documentElement.style.overflow = prevHtmlOverflow
        }
    }, [])

    return(
        <UserBackground>
            <FindPwdForm/>
        </UserBackground>
    )
}