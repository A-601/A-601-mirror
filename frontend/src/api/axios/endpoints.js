// API 엔드포인트 상수 작성
// src/api/axios/endpoint.js
// API 엔드포인트 상수 작성
export const ENDPOINTS = {
    USER: {
        DUPLICATE: {
            CHECK_ID: '/users/signup/check-id',
            CHECK_EMAIL: '/users/signup/email/check',
            CHECK_NICKNAME: '/users/signup/check-nickname',
        },
        USER: {
            SIGNUP: '/users/signup',
            FINDID: '/users/findLoginId',
            SEND_EMAIL_CODE: '/users/signup/email/verification-code',
            CHECK_EMAIL_CODE: '/users/signup/email/verification-code/verify',
            GET_CHANGEPWD_CODE: '/users/password/verification-code',
            CHECK_CHANGEPWD_CODE: '/users/password/verification-code/verify',
            CHANGE_PWD: '/users/password/reset',

        },
        AUTH: {
            LOGIN: '/users/login',
            SOCIAL_LOGIN: '/users/oauth/google',
            LOGOUT: '/users/logout',
        }, 
    },
    TOKEN: {
        TOKEN:{
            REFRESHTOKEN: '/users/token/refresh',
            GUESTLOGIN: '/users/guest',
        }
    }
}
