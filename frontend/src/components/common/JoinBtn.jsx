// src/components/common/JoinBtn.jsx
import { memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * 상태별 버튼 설정 (정적 객체로 분리)
 * 매 렌더링마다 객체 생성하지 않도록 최적화
 */
const STATUS_CONFIG = {
  WAITING: {
    label: '승선',
    backgroundColor: '#dc2626',
    cursor: 'pointer',
    disabled: false,
  },
  INGAME: {
    label: '진행중',
    backgroundColor: '#4b5563',
    cursor: 'not-allowed',
    disabled: true,
  },
  FULL: {
    label: '만원',
    backgroundColor: '#4b5563',
    cursor: 'not-allowed',
    disabled: true,
  },
};

/**
 * 기본 버튼 스타일 (정적 객체)
 */
const baseButtonStyle = {
  padding: '8px 24px',
  borderRadius: '8px',
  border: 'none',
  color: 'white',
  fontWeight: 'bold',
  transition: 'all 0.2s',
  fontSize: '14px',
};

/**
 * 방 참가 버튼 컴포넌트
 */
const JoinBtn = memo(({ roomId, status = 'WAITING', onJoin }) => {
  const navigate = useNavigate();
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.WAITING;
  
  const handleClick = useCallback(() => {
    if (config.disabled) return;
    
    // 외부 핸들러 호출 (API 호출 등)
    if (onJoin) {
      onJoin(roomId);
    }
    
    // /lobby로 이동
    navigate('/lobby/roomId');
  }, [roomId, config.disabled, onJoin, navigate]);

  return (
    <button
      onClick={handleClick}
      disabled={config.disabled}
      style={{
        ...baseButtonStyle,
        backgroundColor: config.backgroundColor,
        cursor: config.cursor,
      }}
    >
      {config.label}
    </button>
  );
});

JoinBtn.displayName = 'JoinBtn';

export default JoinBtn;