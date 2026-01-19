import { create } from 'zustand';
import api from '../lib/api';

const useAuthStore = create((set) => ({
  user: JSON.parse(sessionStorage.getItem('user') || 'null'),
  isAuthenticated: !!sessionStorage.getItem('accessToken'),
  
  login: async (loginId, password) => {
    try {
      const response = await api.post('/auth/login', { loginId, password });
      const { accessToken, refreshToken, nickname } = response.data;
      
      sessionStorage.setItem('accessToken', accessToken);
      sessionStorage.setItem('userId', loginId);  // userId 저장
      if (refreshToken) {
        sessionStorage.setItem('refreshToken', refreshToken);
      }
      const userData = { nickname, loginId };
      sessionStorage.setItem('user', JSON.stringify(userData));
      
      set({ isAuthenticated: true, user: userData });
      return true;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  },

  logout: () => {
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem('user');
    set({ user: null, isAuthenticated: false });
  },
}));

export default useAuthStore;
