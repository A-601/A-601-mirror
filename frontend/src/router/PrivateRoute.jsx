// src/router/PrivateRoute.jsx
import { Navigate, useLocation } from 'react-router-dom'

const isAuthed = () => {
  // 액세스 토큰이 없어도 리프레시 토큰이 있다면 인증된 것으로 간주
  // 인터셉터가 첫 API 요청 시 자동으로 액세스 토큰을 살려낼 것이기 때문
  return Boolean(sessionStorage.getItem('access_token')) || Boolean(sessionStorage.getItem('refresh_token'));
}

    export default function PrivateRoute({ children }) {
    const location = useLocation()

    // 로그인 안 되어 있으면 → 로그인 페이지
    if (!isAuthed()) {
        return (
        <Navigate
            to="/login"
            replace
            state={{ from: location }}
        />
        )
    }

    // 로그인 되어 있으면 children 렌더
    return children
}
