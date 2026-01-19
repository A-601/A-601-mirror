// src/router/index.jsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import PublicRoute from './PublicRoute';
import GameMain from '../pages/Mainpage/GameMain'
import Login from '../pages/Login/Login';
import LobbyTest from '../pages/Lobby/LobbyTest';
import LobbyUITest from '../pages/Lobby/LobbyUITest';
/**
 * 라우터 설정
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },

  {
    path: '*',
    element: <Navigate to="/login" replace />,
  },

  {
    path: '/login',
    element: (
      <PublicRoute>
        <Login/>
      </PublicRoute>
    ),
  },

  {
    path: '/main',
    element: (
      <PrivateRoute>
        <GameMain/>
      </PrivateRoute>
    ),
  },

  {
    path: '/lobby',
    element: (
      <PrivateRoute>
        <LobbyUITest/>
      </PrivateRoute>
    ),
  }

]);

export default router;