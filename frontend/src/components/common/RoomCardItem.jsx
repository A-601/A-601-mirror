// src/components/common/RoomCardItem.jsx
import { memo } from 'react';
import { Lock } from 'lucide-react';

const RoomCardItem = memo(({
  roomId,
  title,
  currUsers = 0,
  maxUsers = 8,
  isPrivate = false,
  status = 'WAITING',

  onJoinPublic,
  onOpenPrivateJoin,
}) => {
  const isFull = currUsers >= maxUsers;
  const isInProgress = status !== 'WAITING';
  const isDisabled = isFull || isInProgress;

  const handleJoinClick = () => {
    if (isDisabled) return;

    if (isPrivate) {
      onOpenPrivateJoin?.({ roomId, title });
    } else {
      onJoinPublic?.(roomId);
    }
  };

  return (
    <div
      className="flex items-center relative transition-all duration-300"
      style={{
        background: 'linear-gradient(to right, rgba(255, 0, 0, 0.05), transparent)',
        borderLeft: `5px solid ${isFull ? 'var(--color-red-dark)' : 'var(--color-red)'}`,
        borderBottom: '1px solid var(--color-red-dim)',
        padding: '10px',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = isFull ? 'var(--color-red-dark-dim)' : 'var(--color-red-dim)';
        e.currentTarget.style.boxShadow = '0 0 15px rgba(255, 0, 0, 0.3)';
        e.currentTarget.style.transform = 'translateX(5px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'linear-gradient(to right, rgba(255, 0, 0, 0.05), transparent)';
        e.currentTarget.style.boxShadow = '';
        e.currentTarget.style.transform = '';
      }}
    >
      {/* 섹터 ID */}
      <div style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: '0.8rem', opacity: 0.6, marginRight: '15px' }}>
        [SEC-{String(roomId).slice(0, 6).toUpperCase()}]
      </div>

      {/* 방 이름 (왼쪽 정렬, 크기 증가) */}
      <div
        className="font-bold"
        style={{
          flex: 1,
          fontSize: '1.3rem',
          color: 'var(--color-neon-white)',
          textShadow: isFull
            ? '0 0 8px rgba(255, 255, 255, 0.3), 0 0 15px var(--color-red-dark)'
            : '0 0 8px rgba(255, 255, 255, 0.3), 0 0 15px var(--color-red)',
        }}
      >
        {title}
      </div>

      {/* 메타 정보 (진입 버튼 왼쪽) */}
      <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '4px', opacity: 0.8, minWidth: '110px', textAlign: 'left' }}>
        <span>상태: {isInProgress ? '진행중' : isFull ? '만원' : '개방'}</span>
        <span>인원: {currUsers} / {maxUsers}</span>
        {isPrivate && <span>보안: 높음 <Lock size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /></span>}
      </div>

      {/* 진입 버튼 */}
      <button
        onClick={handleJoinClick}
        disabled={isDisabled}
        className="font-bold relative overflow-hidden transition-all duration-300"
        style={{
          background: 'transparent',
          border: `2px solid ${isDisabled ? 'var(--color-red-dark)' : 'var(--color-red)'}`,
          color: isDisabled ? 'var(--color-red-dark)' : 'var(--color-red)',
          padding: '10px 20px',
          fontFamily: 'Orbitron, sans-serif',
          fontSize: isInProgress ? '0.9rem' : '1rem',
          minWidth: '80px',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          opacity: isDisabled ? 0.5 : 1,
        }}
        onMouseEnter={(e) => {
          if (!isDisabled) {
            e.currentTarget.style.background = 'var(--color-red-dim)';
            e.currentTarget.style.boxShadow = '0 0 20px var(--color-red)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isDisabled) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.boxShadow = '';
          }
        }}
      >
        {isInProgress ? '진행중' : isFull ? '만원' : '탑승'}
      </button>
    </div>
  );
});

RoomCardItem.displayName = 'RoomCardItem';
export default RoomCardItem;
