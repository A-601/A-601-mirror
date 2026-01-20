import { Navigate } from 'react-router-dom'

// 임시 로그인 판별(나중에 zustand authStore로 대체)
const isAuthed = () => {
    return Boolean(localStorage.getItem('access_token'))
}

export default function PublicRoute({ children }) {
    if (isAuthed()) return <Navigate to="/" replace />
    return children
}
