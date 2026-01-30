// src/api/axios/interceptors.js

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
    (error) => {
      //401: 인증 실패
      if (error?.response?.status === 401) {
        sessionStorage.removeItem("access_token");
        window.location.href = "/login";
      }
      return Promise.reject(error);
    },
  );

  return api;
}
