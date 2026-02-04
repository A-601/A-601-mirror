// src/api/axios/interceptors.js
import { ENDPOINTS } from "./endpoints";

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export function setupInterceptors(api) {
  //요청 보내기 전
  api.interceptors.request.use(
    (config) => {
      const token = sessionStorage.getItem("access_token");
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error),
  );
  //응답 받은 후
  api.interceptors.response.use(
    (res) => res,
    async (error) => {
      const originalRequest = error.config;

      //401: 인증 실패 - refreshToken으로 갱신 시도
      if (error?.response?.status === 401 && !originalRequest._retry) {
        // refresh 요청 자체가 실패한 경우 로그아웃
        if (originalRequest.url === ENDPOINTS.TOKEN.TOKEN.REFRESHTOKEN) {
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("refresh_token");
          window.location.href = "/login";
          return Promise.reject(error);
        }

        // 이미 토큰 갱신 중이면 큐에 추가
        if (isRefreshing) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then((token) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              return api(originalRequest);
            })
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        const refreshToken = sessionStorage.getItem("refresh_token");

        if (!refreshToken) {
          sessionStorage.removeItem("access_token");
          window.location.href = "/login";
          return Promise.reject(error);
        }

        try {
          const res = await api.post(ENDPOINTS.TOKEN.TOKEN.REFRESHTOKEN, {
            refresh_token: refreshToken,
          });

          if (res.data.isSuccess) {
            const newAccessToken = res.data.result.access_token;
            const newRefreshToken = res.data.result.refresh_token;

            sessionStorage.setItem("access_token", newAccessToken);
            if (newRefreshToken) {
              sessionStorage.setItem("refresh_token", newRefreshToken);
            }

            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            processQueue(null, newAccessToken);

            return api(originalRequest);
          } else {
            throw new Error("Token refresh failed");
          }
        } catch (refreshError) {
          processQueue(refreshError, null);
          sessionStorage.removeItem("access_token");
          sessionStorage.removeItem("refresh_token");
          window.location.href = "/login";
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    },
  );

  return api;
}
