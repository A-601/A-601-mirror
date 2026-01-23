// API 엔드포인트 상수 작성
// src/api/axios/endpoint.js
// API 엔드포인트 상수 작성
export const ENDPOINTS = {
    USER: {
        DUPLICATE: {
            CHECK_ID: '/api/users/signup/check-id',
            CHECK_EMAIL: '/api/users/signup/email/check',
            CHECK_NICKNAME: '/api/users/check-nickname',
        },
        USER: {
            SIGNUP: '/api/users/signup',
            FINDID: '/api/users/findLoginId',
            SEND_EMAIL_CODE: '/api/users/signup/email/verification-code',
            CHECK_EMAIL_CODE: '/api/users/signup/email/verification-code/verify',
            GET_CHANGEPWD_CODE: '/api/users/password/verification-code',
            CHECK_CHANGEPWD_CODE: '/api/users/password/verification-code/verify',
            CHANGE_PWD: '/api/users/password/reset',

        },
        AUTH: {
            LOGIN: '/api/users/login',
            SOCIAL_LOGIN: '/api/users/oauth/google',
            LOGOUT: '/api/users/logout',
        }, 
        PROFILE:{
            GET_PROFILE:'/api/users/me',
            UPDATE_PROFILE_IMAGE:'/api/users/me/updateProfileImage',
            UPDATE_NICKNAME:'/api/users/me/updateNickName',
            WITHDRAW:'/api/users/me/withdraw',
            CHANGE_PWD:'/api/users/me/changePwd',
        },
    },
    TOKEN: {
        TOKEN:{
            REFRESHTOKEN: '/api/users/token/refresh',
            GUESTLOGIN: '/api/users/guest',
        }
    },
    ROOM:{
        MAKEROOM: '/api/rooms',
        ROOMLIST: '/api/rooms/list',
        SEARCHROOM: '/api/rooms/search',
        CHECK_JOIN: '/api/rooms/check',
        JOIN_ROOM: '/api/room/join',
        GETINFO: '/api/rooms/info',
        CHECK_TITLE_DUPLICATE: '/api/rooms/title',
        ROOMS: '/api/rooms',
    },


    
}
