// src/router/PrivateRoute.jsx

/**
 * 인증된 사용자만 접근 가능한 라우트 (1/16현재 페이지 테스트용 임시 버전)
 * 
 * TODO: 로그인 API 및 Zustand store 연동 후 실제 인증 로직 구현
 * - useAuthStore에서 isLoggedIn 상태 확인
 * - 로그인하지 않은 경우 /login으로 리다이렉트
 * 
 * 현재: 모든 사용자 접근 허용 (개발 편의)
 */
export default function PrivateRoute({ children }) {
  // TODO: 실제 인증 로직
  // const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  // 
  // if (!isLoggedIn) {
  //   return <Navigate to="/login" replace />;
  // }

  // 개발 중에는 모든 접근 허용
  return children;
}