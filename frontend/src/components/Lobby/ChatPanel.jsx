// src/components/Lobby/ChatPanel.jsx
import { memo, useState, useCallback, useRef, useEffect } from 'react'
import { MessageCircle, X } from 'lucide-react'
import ChatMessage from './ChatMessage'

/**
 * 채팅 패널 컴포넌트
 *
 * @param {Array} messages - 메시지 목록
 * @param {boolean} isOpen - 패널 열림 상태
 * @param {function} onClose - 닫기 핸들러
 * @param {function} onSendMessage - 메시지 전송 핸들러
 * @param {string} currentUserId - 현재 사용자 ID (내 메시지 구분용)
 * @param {boolean} disabled - ✅ 송신 비활성화 (ex: 사망자)
 */
const ChatPanel = memo(
  ({
    messages = [],
    isOpen = true,
    onClose,
    onSendMessage,
    currentUserId,
    disabled = false,
  }) => {
    const [inputValue, setInputValue] = useState('')
    const messagesEndRef = useRef(null)

    /**
     * 메시지 목록 맨 아래로 스크롤
     */
    const scrollToBottom = useCallback(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [])

    /**
     * 새 메시지가 추가되면 스크롤
     */
    useEffect(() => {
      scrollToBottom()
    }, [messages, scrollToBottom])

    /**
     * ✅ disabled로 바뀌면 입력값 정리(송신 방지 UX)
     */
    useEffect(() => {
      if (disabled) setInputValue('')
    }, [disabled])

    /**
     * 메시지 전송 핸들러
     */
    const handleSend = useCallback(() => {
      if (disabled) return

      const trimmedValue = inputValue.trim()
      if (!trimmedValue) return

      if (onSendMessage) {
        onSendMessage(trimmedValue)
      }
      setInputValue('')
    }, [inputValue, onSendMessage, disabled])

    /**
     * Enter 키 핸들러
     */
    const handleKeyPress = useCallback(
      (e) => {
        if (disabled) return

        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault()
          handleSend()
        }
      },
      [handleSend, disabled]
    )

    return (
      <div
        style={{
          width: isOpen ? 280 : 0,
          background: '#282A2E',
          borderRadius: 8,
          border: isOpen ? '1px solid rgba(255, 0, 0, 0.2)' : 'none',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          opacity: isOpen ? 1 : 0,
        }}
      >
        {/* 채팅 헤더 */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255, 0, 0, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageCircle size={18} color="#FF0000" />
            <span style={{ color: '#fff', fontSize: 14, fontWeight: 500 }}>채팅</span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} color="#9ca3af" />
          </button>
        </div>

        {/* 메시지 목록 */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 12,
          }}
        >
          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              nickname={msg.nickname}
              message={msg.message}
              color={msg.color}
              isMe={msg.userId === currentUserId}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* 채팅 입력 */}
        <div
          style={{
            padding: 12,
            borderTop: '1px solid rgba(255, 0, 0, 0.2)',
            display: 'flex',
            gap: 8,
            opacity: disabled ? 0.75 : 1,
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              if (disabled) return
              setInputValue(e.target.value)
            }}
            onKeyPress={handleKeyPress}
            placeholder={disabled ? '사망자는 채팅을 보낼 수 없습니다.' : '메시지 입력...'}
            disabled={disabled}
            style={{
              flex: 1,
              padding: '8px 12px',
              background: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 0, 0, 0.3)',
              borderRadius: 6,
              color: '#fff',
              fontSize: 13,
              outline: 'none',
              cursor: disabled ? 'not-allowed' : 'text',
            }}
          />
          <button
            onClick={handleSend}
            disabled={disabled}
            style={{
              padding: '8px 16px',
              background: disabled ? 'rgba(255, 0, 0, 0.35)' : '#FF0000',
              border: 'none',
              borderRadius: 6,
              color: '#fff',
              fontSize: 13,
              cursor: disabled ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
            }}
          >
            {disabled ? '관전' : '전송'}
          </button>
        </div>
      </div>
    )
  }
)

ChatPanel.displayName = 'ChatPanel'

export default ChatPanel
