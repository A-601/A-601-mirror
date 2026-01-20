
// const JoinBtn = ({ status }) => {
//     return (
//      <button
//           style={{
//             padding: '8px 24px',
//             borderRadius: '8px',
//             border: 'none',
//             backgroundColor: status === 'WAITING' ? '#dc2626' : '#4b5563',
//             color: 'white',
//             fontWeight: 'bold',
//             cursor: status === 'WAITING' ? 'pointer' : 'not-allowed',
//             transition: 'all 0.2s',
//           }}
//           disabled={status !== 'WAITING'}
//         >
//           {status === 'WAITING' ? '승선' : status === 'INGAME' ? '진행중' : '만원'}
//         </button>
//     );
// }; 

// export default JoinBtn;


// src/components/common/JoinBtn.jsx
import { memo, useCallback } from 'react';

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
 * 
 * @param {string} roomId - 방 고유 ID (API 호출 시 사용)
 * @param {string} status - 방 상태 ('WAITING' | 'INGAME' | 'FULL')
 * @param {function} onJoin - 참가 버튼 클릭 핸들러 (optional)
 * 
 * @optimization
 * - memo로 props 변경 시에만 리렌더링
 * - STATUS_CONFIG를 외부에 정의하여 매 렌더링마다 객체 생성 방지
 * - useCallback으로 클릭 핸들러 메모이제이션
 */
const JoinBtn = memo(({ roomId, status = 'WAITING', onJoin }) => {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.WAITING;
  
  /**
   * 참가 버튼 클릭 핸들러
   * useCallback으로 메모이제이션하여 자식 컴포넌트 리렌더링 방지
   */
  const handleClick = useCallback(() => {
    if (config.disabled) return;
    
    // TODO: API 연동 시 방 참가 로직 구현
    // POST /room/join/{roomId}
    console.log(`방 참가 요청: ${roomId}`);
    
    // 외부에서 전달받은 핸들러가 있으면 호출
    if (onJoin) {
      onJoin(roomId);
    }
  }, [roomId, config.disabled, onJoin]);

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
