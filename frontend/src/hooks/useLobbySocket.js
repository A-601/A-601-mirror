// // hooks/useLobbySocket.js
// import { useEffect, useRef, useCallback, useState } from 'react';
// import { Client } from '@stomp/stompjs';
// import SockJS from 'sockjs-client';
// import { useAppStore } from '../store/useAppStore';

// const SOCKET_URL = import.meta.env.VITE_API_URL 
//   ? `${import.meta.env.VITE_API_URL.replace('/api', '')}/ws-stomp`
//   : 'http://localhost:8080/ws-stomp';

// /**
//  * WebSocket 통신 Hook
//  * - 방 상태 동기화
//  * - 채팅 메시지 송수신
//  * - 게임 준비 상태 관리
//  */
