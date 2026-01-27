import { useCallback, useEffect, useState } from 'react'
import { useRoomContext } from '@livekit/components-react'

export function useLiveKitChat({ currentUserId }) {
  const room = useRoomContext()
  const [messages, setMessages] = useState([])

  useEffect(() => {
    if (!room) return

    const decoder = new TextDecoder()

    const handleDataReceived = (payload, participant) => {
      try {
        const textData = payload instanceof Uint8Array ? decoder.decode(payload) : String(payload ?? '')
        const parsed = JSON.parse(textData)

        setMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}-${Math.random()}`,
            userId: participant?.identity || 'unknown',
            nickname: participant?.identity || '익명',
            message: parsed?.text ?? '',
            color: parsed?.color || '#FF6B6B',
          },
        ])
      } catch (e) {
        console.error('❌ dataReceived 처리 실패:', e)
      }
    }

    room.on('dataReceived', handleDataReceived)
    return () => {
      room.off('dataReceived', handleDataReceived)
    }
  }, [room])

  const send = useCallback(
    (text) => {
      if (!room) return
      const trimmed = String(text ?? '').trim()
      if (!trimmed) return

      const messageData = { text: trimmed, color: '#FF6B6B', timestamp: Date.now() }

      try {
        const encoder = new TextEncoder()
        const data = encoder.encode(JSON.stringify(messageData))
        room.localParticipant.publishData(data, { reliable: true })

        setMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}`,
            userId: currentUserId || 'unknown',
            nickname: '나',
            message: trimmed,
            color: '#FF6B6B',
          },
        ])
      } catch (e) {
        console.error('❌ 메시지 전송 실패:', e)
      }
    },
    [room, currentUserId]
  )

  return { messages, send }
}
