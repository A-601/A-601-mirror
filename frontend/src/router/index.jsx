// src/router/index.jsx
import { createBrowserRouter, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import PublicRoute from './PublicRoute';
import Login from '../pages/Login/Login';
import Signup from '../pages/Login/Signup';
import FindId from '../pages/Login/FindID';
import FindPwd from '../pages/Login/FindPwd';
import MyPage from '../pages/MyProfile/MyProfile';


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
    path: '/signup',
    element: (
      <PublicRoute>
        <Signup/>
      </PublicRoute>
    ),
  },
  {
    path: '/findid',
    element: (
      <PublicRoute>
        <FindId/>
      </PublicRoute>
    ),
  },
  {
    path: '/findpwd',
    element: (
      <PublicRoute>
        <FindPwd/>
      </PublicRoute>
    ),
  },
  {
    path: '/mypage',
    element: (
      <PublicRoute>
        <MyPage/>
      </PublicRoute>
    ),
  },

])

export default router