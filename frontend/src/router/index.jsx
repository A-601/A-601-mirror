// src/router/index.jsx
import { createBrowserRouter } from 'react-router-dom';
import RootLayout from '../layouts/RootLayout';
import PrivateRoute from './PrivateRoute';
import PublicRoute from './PublicRoute';

// Pages - Lazy Loading
import { lazy } from 'react';


// const LoginPage = lazy(() => import('../pages/Auth/Login'));
// const SignupPage = lazy(() => import('../pages/Auth/Signup'));
// const MainPage = lazy(() => import('../pages/Main'));
// const LobbyPage = lazy(() => import('../pages/Lobby'));
// const GamePage = lazy(() => import('../pages/Game'));
// const MyPage = lazy(() => import('../pages/MyPage'));
// const NotFoundPage = lazy(() => import('../pages/NotFound'));

/**
 * 라우터 설정
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      // Public Routes (로그인 안 한 사용자만 접근)
      {
        element: <PublicRoute />,
        children: [
          {
            path: 'login',
            element: <LoginPage />,
          },
          {
            path: 'signup',
            element: <SignupPage />,
          },
        ],
      },

      // Private Routes (로그인 한 사용자만 접근)
      {
        element: <PrivateRoute />,
        children: [
          {
            index: true,
            element: <MainPage />,
          },
          {
            path: 'lobby/:roomId',
            element: <LobbyPage />,
          },
          {
            path: 'game/:roomId',
            element: <GamePage />,
          },
          {
            path: 'mypage',
            element: <MyPage />,
          },
        ],
      },

     
    ],
  },
]);