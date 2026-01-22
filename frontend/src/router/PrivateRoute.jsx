// src/router/PrivateRoute.jsx
import { Navigate, useLocation } from 'react-router-dom'

const isAuthed = () => {
    return Boolean(sessionStorage.getItem('access_token'))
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
