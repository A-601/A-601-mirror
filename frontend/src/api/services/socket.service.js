// src/services/socketService.js - WebSocket 연결만 담당
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'ws://도메인/ws-stomp';

class SocketService {
  constructor() {
    this.client = null;
    this.subscriptions = new Map();
    this.messageHandlers = new Map(); // 외부에서 핸들러 등록
  }

  connect({ accessToken, roomId, password, onConnected, onError }) {
    this.client = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
        roomId,
        password: password || '',
      },
      reconnectDelay: 5000,
    });

    this.client.onConnect = () => onConnected?.();
    this.client.onStompError = (frame) => onError?.(frame);
    this.client.activate();
  }

  subscribe(topic, handler) {
    if (!this.client?.connected) return null;
    const subscription = this.client.subscribe(topic, (message) => {
      handler(JSON.parse(message.body));
    });
    this.subscriptions.set(topic, subscription);
    return subscription;
  }

  publish(destination, body = {}) {
    if (!this.client?.connected) return;
    this.client.publish({
      destination,
      body: JSON.stringify(body),
    });
  }

  disconnect() {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions.clear();
    this.client?.deactivate();
    this.client = null;
  }

  get isConnected() {
    return this.client?.connected ?? false;
  }
}

export const socketService = new SocketService();