import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 만약 401 에러가 발생했고, 이미 재시도한 요청이 아니라면
    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      // 로그인 요청 자체가 실패한 경우는 제외
      if (originalRequest.url.includes('/auth/login')) {
        return Promise.reject(error);
      }
      
      originalRequest._retry = true;

      try {
        const refreshToken = sessionStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('Refresh token not found');
        }

        // 토큰 갱신 요청 (새로운 axios 인스턴스 사용 권장 또는 직접 호출)
        const { data } = await axios.post('http://localhost:8080/api/auth/refresh', {}, {
          headers: {
            'RefreshToken': refreshToken
          }
        });

        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = data;

        // 새로운 토큰 저장
        sessionStorage.setItem('accessToken', newAccessToken);
        if (newRefreshToken) {
          sessionStorage.setItem('refreshToken', newRefreshToken);
        }

        // 실패했던 요청의 헤더 갱신 후 재요청
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);

      } catch (refreshError) {
        // 갱신 실패 시 로그아웃 처리
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        sessionStorage.removeItem('user');
        window.location.href = '/';
        return Promise.reject(refreshError);
      }
    }
    
    // 403 Forbidden 등 그 외 에러 처리
    if (error.response && error.response.status === 403) {
      sessionStorage.removeItem('accessToken');
      sessionStorage.removeItem('refreshToken');
      sessionStorage.removeItem('user');
      window.location.href = '/';
    }

    return Promise.reject(error);
  }
);

export default api;
