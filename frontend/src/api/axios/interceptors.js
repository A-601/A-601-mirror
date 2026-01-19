//import axios

export function setupInterceptors(api) {
    api.interceptors.request.use(
        (config) => {
        const token = sessionStorage.getItem('access_token')
        if (token) config.headers.Authorization = `Bearer ${token}`
        return config
        },
        (error) => Promise.reject(error)
    )

    api.interceptors.response.use(
        (res) => res,
        (error) => {
        // 예: 401이면 로그아웃 or refresh 흐름 등
        // if (error?.response?.status === 401) { ... }
        return Promise.reject(error)
        }
    )

    return api
}
