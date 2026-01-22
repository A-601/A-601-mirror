import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

const SOCKET_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws-stomp'

class SocketService {
  constructor() {
    this.client = null
    this.subscriptions = new Map()
    this.messageHandlers = new Map() // 외부에서 핸들러 등록 (현재 미사용)
  }

  connect({ accessToken, roomId, password, onConnected, onError }) {
    console.log('[ws] connect() called:', {
      socketUrl: SOCKET_URL,
      hasAccessToken: Boolean(accessToken),
      roomId,
      hasPassword: Boolean(password),
    })

    this.client = new Client({
      webSocketFactory: () => {
        console.log('[ws] webSocketFactory()')
        return new SockJS(SOCKET_URL)
      },
      connectHeaders: {
        Authorization: `Bearer ${accessToken}`,
        roomId,
        password: password || '',
      },
      reconnectDelay: 5000,
      // debug: (msg) => console.log('[stomp debug]', msg), // 필요 시 활성화
    })

    this.client.onConnect = (frame) => {
      console.log('[ws] onConnect ✅', {
        connected: this.client?.connected,
        headers: frame?.headers,
      })
      onConnected?.()
    }

    this.client.onStompError = (frame) => {
      console.error('[ws] onStompError ❌', {
        headers: frame?.headers,
        body: frame?.body,
      })
      onError?.(frame)
    }

    this.client.onWebSocketError = (evt) => {
      console.error('[ws] onWebSocketError ❌', evt)
    }

    this.client.onWebSocketClose = (evt) => {
      console.warn('[ws] onWebSocketClose ⚠️', {
        code: evt?.code,
        reason: evt?.reason,
        wasClean: evt?.wasClean,
      })
    }

    this.client.activate()
  }

  subscribe(topic, handler) {
    if (!topic) {
      console.warn('[ws] subscribe() topic is empty')
      return null
    }

    if (!this.client) {
      console.warn('[ws] subscribe() skipped: client is null:', topic)
      return null
    }

    if (!this.client.connected) {
      console.warn('[ws] subscribe() skipped: not connected yet:', topic)
      return null
    }

    // ✅ 구독 시점 로그
    console.log('[ws] subscribe OK ✅', topic)

    // ✅ 중복 구독 방지(선택): 같은 topic을 또 구독하려는 경우 기존 구독 해제 후 재구독
    if (this.subscriptions.has(topic)) {
      console.warn('[ws] subscribe() duplicate topic -> replace:', topic)
      try {
        this.subscriptions.get(topic)?.unsubscribe?.()
      } catch (e) {
        console.warn('[ws] unsubscribe failed (ignored):', e)
      }
      this.subscriptions.delete(topic)
    }

    const subscription = this.client.subscribe(topic, (message) => {
      const raw = message?.body

      // ✅ 수신 로그 (raw)
      console.log('[ws] recv 📩', { topic, raw })

      try {
        const parsed = JSON.parse(raw)
        // ✅ 수신 로그 (parsed)
        console.log('[ws] recv parsed ✅', { topic, parsed })

        handler(parsed)
      } catch (e) {
        console.error('[ws] recv parse fail ❌', { topic, raw, error: e })
      }
    })

    this.subscriptions.set(topic, subscription)
    return subscription
  }

  publish(destination, body = {}) {
    if (!destination) {
      console.warn('[ws] publish() destination is empty')
      return
    }

    if (!this.client) {
      console.warn('[ws] publish() skipped: client is null:', destination)
      return
    }

    if (!this.client.connected) {
      console.warn('[ws] publish() skipped: not connected yet:', destination)
      return
    }

    // ✅ 전송 로그
    console.log('[ws] publish 🚀', { destination, body })

    this.client.publish({
      destination,
      body: JSON.stringify(body),
    })
  }

  disconnect() {
    console.log('[ws] disconnect()')

    this.subscriptions.forEach((sub, topic) => {
      try {
        console.log('[ws] unsubscribe:', topic)
        sub.unsubscribe()
      } catch (e) {
        console.warn('[ws] unsubscribe failed (ignored):', topic, e)
      }
    })

    this.subscriptions.clear()

    try {
      this.client?.deactivate()
    } catch (e) {
      console.warn('[ws] deactivate failed (ignored):', e)
    }

    this.client = null
  }

  get isConnected() {
    return this.client?.connected ?? false
  }
}

export const socketService = new SocketService()
