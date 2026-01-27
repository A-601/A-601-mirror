import { useEffect } from 'react'
import UserBackground from '../../components/common/loginBackground'
import LoginForm from '../../components/Login/LoginForm'
import { playLoginBgm } from '../../utils/bgm'

export default function Login() {
    useEffect(() => {
        const prevBodyOverflow = document.body.style.overflow
        const prevHtmlOverflow = document.documentElement.style.overflow

        document.body.style.overflow = 'hidden'
        document.documentElement.style.overflow = 'hidden'


        playLoginBgm()

        return () => {
        document.body.style.overflow = prevBodyOverflow
        document.documentElement.style.overflow = prevHtmlOverflow

        }
    }, [])

    return (
        <UserBackground>
        <LoginForm />
        </UserBackground>
    )
}
