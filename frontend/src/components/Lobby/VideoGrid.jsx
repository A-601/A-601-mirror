// src/components/Lobby/VideoGrid.jsx
import { memo, useCallback } from 'react';
import UserCam from './UserCam';

/**
 * 비디오 그리드 컴포넌트
 * 
 * @param {Array} participants - 참가자 목록
 * @param {number} maxPlayers - 최대 인원 (6 또는 8)
 * @param {string} selectedUserId - 선택된 유저 ID
 * @param {function} onSelectUser - 유저 선택 핸들러
 */
const VideoGrid = memo(({ 
  participants = [], 
  maxPlayers = 6, 
  selectedUserId,
  onSelectUser 
}) => {
  // 6인: 3x2, 8인: 4x2
  const gridCols = maxPlayers === 6 ? 3 : 4;

  /**
   * 유저 클릭 핸들러
   */
  const handleUserClick = useCallback((userId) => {
    if (onSelectUser) {
      onSelectUser(userId);
    }
  }, [onSelectUser]);

  return (
    <div
      style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
        gridTemplateRows: 'repeat(2, 1fr)',
        gap: 12,
      }}
    >
      {/* 참가자 카메라 */}
      {participants.map((participant) => (
        <UserCam
          key={participant.id}
          participant={participant}
          isSelected={selectedUserId === participant.id}
          onClick={() => handleUserClick(participant.id)}
        />
      ))}

      {/* 빈 슬롯 */}
      {Array.from({ length: maxPlayers - participants.length }).map((_, idx) => (
        <div
          key={`empty-${idx}`}
          style={{
            background: 'rgba(26, 26, 46, 0.5)',
            borderRadius: 8,
            border: '2px dashed rgba(255, 0, 0, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#4b5563',
            fontSize: 14,
          }}
        >
          대기 중...
        </div>
      ))}
    </div>
  );
});

VideoGrid.displayName = 'VideoGrid';

export default VideoGrid;
