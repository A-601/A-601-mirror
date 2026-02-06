import { createBrowserRouter, Navigate } from "react-router-dom";
import LobbyMain from "../pages/Lobby/LobbyMain";
import FindId from "../pages/Login/FindID";
import FindPwd from "../pages/Login/FindPwd";
import Login from "../pages/Login/Login";
import Signup from "../pages/Login/Signup";
import GameMain from "../pages/Mainpage/GameMain";
import MyPage from "../pages/MyProfile/MyProfile";
import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute";
/**
 * 라우터 설정
 */
export const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/login" replace />,
  },

  {
    path: "*",
    element: <Navigate to="/login" replace />,
  },

  {
    path: "/login",
    element: (
      <PublicRoute>
        <Login />
      </PublicRoute>
    ),
  },
  {
    path: "/signup",
    element: (
      <PublicRoute>
        <Signup />
      </PublicRoute>
    ),
  },
  {
    path: "/findid",
    element: (
      <PublicRoute>
        <FindId />
      </PublicRoute>
    ),
  },
  {
    path: "/findpwd",
    element: (
      <PublicRoute>
        <FindPwd />
      </PublicRoute>
    ),
  },
  {
    path: "/mypage",
    element: (
      <PrivateRoute>
        <MyPage />
      </PrivateRoute>
    ),
  },
  {
    path: "/main",
    element: (
      <PrivateRoute>
        <GameMain />
      </PrivateRoute>
    ),
  },
  {
    path: "/lobby/:roomId",
    element: (
      <PrivateRoute>
        <LobbyMain />
      </PrivateRoute>
    ),
  },
]);

export default router;
