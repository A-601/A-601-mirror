import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const SOCKET_URL =
  import.meta.env.VITE_WS_URL || "http://localhost:8080/ws-stomp";

class SocketService {
  constructor() {
    this.client = null;
    this.subscriptions = new Map();
  }

  connect({ accessToken, roomId, password, onConnected, onError }) {
    this.client = new Client({
      webSocketFactory: () => new SockJS(SOCKET_URL),
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
        roomId,
        password: password || "",
      },
      reconnectDelay: 5000,
    });

    this.client.onConnect = () => {
      onConnected?.();
    };

    this.client.onStompError = (frame) => {
      console.error("[ws] onStompError ❌", {
        headers: frame?.headers,
        body: frame?.body,
      });
      onError?.(frame);

      // ✅ stomp error도 “끊김”으로 간주
      window.dispatchEvent(new Event("ws-disconnected"));
    };

    this.client.onWebSocketError = (evt) => {
      console.error("[ws] onWebSocketError ❌", evt);
      window.dispatchEvent(new Event("ws-disconnected"));
    };

    this.client.onWebSocketClose = (evt) => {
      console.warn("[ws] onWebSocketClose ⚠️", {
        code: evt?.code,
        reason: evt?.reason,
        wasClean: evt?.wasClean,
      });

      // ✅ close는 무조건 튀겨내기 트리거
      window.dispatchEvent(new Event("ws-disconnected"));
    };

    this.client.activate();
  }

  subscribe(topic, handler) {
    if (!topic) return null;
    if (!this.client) return null;
    if (!this.client.connected) return null;

    if (this.subscriptions.has(topic)) {
      try {
        this.subscriptions.get(topic)?.unsubscribe?.();
      } catch {}
      this.subscriptions.delete(topic);
    }

    const subscription = this.client.subscribe(topic, (message) => {
      const raw = message?.body;
      try {
        handler(JSON.parse(raw));
      } catch (e) {
        console.error("[ws] recv parse fail ❌", { topic, raw, error: e });
      }
    });

    this.subscriptions.set(topic, subscription);
    return subscription;
  }

  publish(destination, body = {}) {
    if (!destination) return;
    if (!this.client) return;
    if (!this.client.connected) return;

    this.client.publish({
      destination,
      body: JSON.stringify(body),
    });
  }

  disconnect() {
    this.subscriptions.forEach((sub) => {
      try {
        sub.unsubscribe();
      } catch {}
    });
    this.subscriptions.clear();

    try {
      this.client?.deactivate();
    } catch {}

    this.client = null;
  }

  get isConnected() {
    return this.client?.connected ?? false;
  }
}

export const socketService = new SocketService();
