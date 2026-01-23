// src/router/PublicRoute.jsx
import { Navigate } from 'react-router-dom'

const isAuthed = () => {
    return Boolean(sessionStorage.getItem('access_token'))
}

export default function PublicRoute({ children }) {
    // 이미 로그인 상태면 메인으로
    if (isAuthed()) return <Navigate to="/main" replace />
    return children
}
