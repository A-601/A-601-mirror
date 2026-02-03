// src/hooks/lobby/useLiveKitChat.js
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RoomEvent } from 'livekit-client'
import { useRoomContext } from '@livekit/components-react'

/**
 * ✅ LiveKit Chat Hook (호환성 최강 버전)
 *
 * 목표:
 * - stage 전환(로비/모닝/나이트 등)에서도 안정적으로 동작
 * - LiveKit SDK 버전 차이(이벤트/토픽 처리)에도 최대한 안전
 * - topic 미지정(legacy) 메시지도 수신 가능
 * - "내 메시지" 판별이 항상 일관되도록 로컬 identity를 우선 사용
 */
export function useLiveKitChat({ currentUserId, canReceive = true } = {}) {
  const room = useRoomContext()
  const [messages, setMessages] = useState([])

  // ✅ 1순위: LiveKit 로컬 identity (항상 가장 신뢰)
  const localIdentity = useMemo(() => {
    return String(room?.localParticipant?.identity ?? '').trim()
  }, [room?.localParticipant?.identity])

  // ✅ 최종 "내 id" (fallback 포함)
  const me = useMemo(() => {
    const a = String(localIdentity ?? '').trim()
    if (a) return a
    const b = String(currentUserId ?? '').trim()
    if (b) return b
    return 'unknown'
  }, [localIdentity, currentUserId])

  // ✅ stage 전환 중 stale closure 방지용 ref
  const meRef = useRef(me)
  useEffect(() => {
    meRef.current = me
  }, [me])

  useEffect(() => {
    if (!room) return

    const decoder = new TextDecoder()

    const handleDataReceived = (payload, participant, kind, topic) => {
      try {
        if (!canReceive) return

        // ✅ 호환성: topic이 없거나(''/undefined/null) legacy 메시지는 허용
        // ✅ topic이 있으면 'chat'만 받기 (다른 데이터 채널과 혼선 방지)
        if (topic != null && topic !== '' && topic !== 'chat') return

        const textData = payload instanceof Uint8Array ? decoder.decode(payload) : String(payload ?? '')

        // ✅ 호환성: JSON이 아닐 수도 있으니 파싱 실패 시 raw text로 처리
        let parsed = null
        try {
          parsed = JSON.parse(textData)
        } catch {
          parsed = { text: textData }
        }

        const msgText = String(parsed?.text ?? '').trim()
        if (!msgText) return

        setMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}-${Math.random()}`,
            userId: participant?.identity || 'unknown',
            nickname: participant?.identity || '익명',
            message: msgText,
            color: parsed?.color || '#FF6B6B',
          },
        ])
      } catch (e) {
        console.error('❌ dataReceived 처리 실패:', e)
      }
    }

    // ✅ LiveKit 표준 이벤트 사용 (문자열 이벤트보다 안정적)
    room.on(RoomEvent.DataReceived, handleDataReceived)

    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived)
    }
  }, [room, canReceive])

  const send = useCallback(
    (text) => {
      if (!room?.localParticipant) return false

      const trimmed = String(text ?? '').trim()
      if (!trimmed) return false

      // ✅ payload는 JSON으로 보내되, 수신 측은 plain text도 허용
      const messageData = {
        text: trimmed,
        color: '#FF6B6B',
        timestamp: Date.now(),
      }

      try {
        const encoder = new TextEncoder()
        const data = encoder.encode(JSON.stringify(messageData))

        // ✅ topic 고정(권장) - 다만 수신은 legacy(빈 topic)도 허용하도록 구성됨
        room.localParticipant.publishData(data, { reliable: true, topic: 'chat' })

        // ✅ 로컬 에코: userId는 "로컬 identity" 기준으로 통일해야 isMe 판별이 항상 안정적
        const myId = String(meRef.current ?? '').trim() || 'unknown'

        setMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}-${Math.random()}`,
            userId: myId,
            nickname: '나',
            message: trimmed,
            color: '#FF6B6B',
          },
        ])

        return true
      } catch (e) {
        console.error('❌ 메시지 전송 실패:', e)
        return false
      }
    },
    [room]
  )

  // ✅ 필요하면 외부에서 초기화할 수 있게 확장 가능하지만, 현재는 최소 인터페이스 유지
  return { messages, send }
}
