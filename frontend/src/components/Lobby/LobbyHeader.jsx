// src/components/Lobby/LobbyHeader.jsx
import { memo } from 'react';
import { Users } from 'lucide-react';

/**
 * 로비 헤더 컴포넌트
 * 
 * @param {string} title - 방 제목
 * @param {number} currentUsers - 현재 인원
 * @param {number} maxUsers - 최대 인원
 * @param {function} onToggleMaxUsers - 인원 토글 핸들러 (방장 전용)
 * @param {boolean} isHost - 방장 여부
 */
const LobbyHeader = memo(({ 
  title = '기묘한 우주선', 
  currentUsers = 0, 
  maxUsers = 6,
  onToggleMaxUsers,
  isHost = false
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        padding: '12px 20px',
        borderRadius: 8,
      }}
    >
      {/* 왼쪽: 방 제목 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div>
          <h1 
            style={{ 
              color: '#FF0000', 
              fontSize: 18, 
              fontWeight: 'bold', 
              margin: 0 
            }}
          >
            {title}
          </h1>
        </div>
      </div>

      {/* 오른쪽: 인원 설정 & 현재 인원 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {/* 인원 설정 버튼 (방장만 표시) */}
        {isHost && onToggleMaxUsers && (
          <button
            onClick={onToggleMaxUsers}
            style={{
              padding: '6px 12px',
              background: 'rgba(139, 92, 246, 0.3)',
              border: '1px solid #8B5CF6',
              borderRadius: 6,
              color: '#fff',
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {maxUsers}인승
          </button>
        )}

        {/* 현재 인원 표시 */}
        <div 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 6, 
            color: '#9ca3af' 
          }}
        >
          <Users size={16} />
          <span style={{ fontSize: 14 }}>
            {currentUsers} / {maxUsers}
          </span>
        </div>
      </div>
    </div>
  );
});

LobbyHeader.displayName = 'LobbyHeader';

export default LobbyHeader;
