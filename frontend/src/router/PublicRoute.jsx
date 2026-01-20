<<<<<<< HEAD
// 로그인페이지 및 회원가입용// src/router/PubliceRoute.jsx


export default function PublicRoute({ children }) {
 //모든 접근 허용
  return children;
}
=======
import { Navigate } from 'react-router-dom'

// 임시 로그인 판별(나중에 zustand authStore로 대체)
const isAuthed = () => {
    return Boolean(localStorage.getItem('access_token'))
}

export default function PublicRoute({ children }) {
    if (isAuthed()) return <Navigate to="/" replace />
    return children
}
>>>>>>> d74b294ae6d2a87300b46c5ce2838a589ad49389
