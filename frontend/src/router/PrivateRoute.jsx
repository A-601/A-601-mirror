//private - 로그인한 유저들만 접속
import { Navigate, useLocation } from 'react-router-dom'

// 임시 로그인 판별 (나중에 zustand authStore로 교체)
const isAuthed = () => {
    return Boolean(sessionStorage.getItem('access_token'))
}

export default function PrivateRoute({ children }) {
    const location = useLocation()

    // // 로그인 안 되어 있으면 → 로그인 페이지로 이동
    // if (!isAuthed()) {
    //     return (
    //     <Navigate
    //         to="/login"
    //         replace
    //         state={{ from: location }}
    //     />
    //     )
    // }

    // 로그인 되어 있으면 → children 렌더
    return children
}
