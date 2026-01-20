// src/components/Lobby/ChatMessage.jsx
import { memo } from 'react';

/**
 * 개별 채팅 메시지 컴포넌트
 * 
 * @param {string} nickname - 발신자 닉네임
 * @param {string} message - 메시지 내용
 * @param {string} color - 프로필 색상
 * @param {boolean} isMe - 내 메시지 여부
 */
const ChatMessage = memo(({ nickname, message, color, isMe = false }) => (
  <div 
    style={{ 
      display: 'flex', 
      alignItems: 'flex-start', 
      gap: 8, 
      marginBottom: 8,
      flexDirection: isMe ? 'row-reverse' : 'row',
    }}
  >
    {/* 프로필 아이콘 */}
    <div
      style={{
        width: 24,
        height: 24,
        borderRadius: '50%',
        background: color || '#FF6B6B',
        flexShrink: 0,
      }}
    />
    
    {/* 메시지 내용 */}
    <div style={{ flex: 1, textAlign: isMe ? 'right' : 'left' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
        <span style={{ color: '#9ca3af', fontSize: 12 }}>{nickname}</span>
      </div>
      <p 
        style={{ 
          color: '#fff', 
          fontSize: 13, 
          margin: 0, 
          wordBreak: 'break-word',
          background: isMe ? 'rgba(255, 0, 0, 0.2)' : 'transparent',
          padding: isMe ? '4px 8px' : 0,
          borderRadius: isMe ? 8 : 0,
          display: 'inline-block',
        }}
      >
        {message}
      </p>
    </div>
  </div>
));

ChatMessage.displayName = 'ChatMessage';

export default ChatMessage;
