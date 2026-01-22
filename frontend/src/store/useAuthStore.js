import { create } from 'zustand';
import api from '../lib/api';

const useAuthStore = create((set) => ({
  user: JSON.parse(sessionStorage.getItem('user') || 'null'),
  isAuthenticated: !!sessionStorage.getItem('accessToken'),
  
  login: async (loginId, password) => {
    try {
      const response = await api.post('/users/login', { login_id: loginId, password });
      
      if (!response.data.isSuccess) {
          throw new Error(response.data.message || 'Login failed');
      }

      const { accessToken, refreshToken, id } = response.data.result;
      
      sessionStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        sessionStorage.setItem('refreshToken', refreshToken);
      }
      
      // userId 저장 (WebSocket에서 필요)
      sessionStorage.setItem('userId', String(id));
      
      // TODO: 사용자 정보 조회 API 호출 필요 (현재는 임시 처리)
      // 토큰에 정보가 없으므로 별도 API로 정보를 가져오거나, null 처리 후 추후 구현
      const tempUser = { id, loginId, nickname: `User${id}` }; 
      sessionStorage.setItem('user', JSON.stringify(tempUser));
      
      set({ isAuthenticated: true, user: tempUser });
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
    sessionStorage.removeItem('userId');
    set({ user: null, isAuthenticated: false });
  },
}));

export default useAuthStore;
