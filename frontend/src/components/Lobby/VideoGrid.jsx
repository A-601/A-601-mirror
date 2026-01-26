
import { memo, useEffect } from 'react';
import {
  useParticipants,
  useLocalParticipant,
} from '@livekit/components-react';
import UserCam from './UserCam';

const LobbyVideoGrid = memo(({ maxPlayers = 6, selectedUserId, onSelectUser }) => {
  // ⭐ LiveKit hooks 사용
  const participants = useParticipants();
  const localParticipant = useLocalParticipant();
  
  const gridCols = maxPlayers === 6 ? 3 : 4;
  const emptySlots = Math.max(0, maxPlayers - participants.length);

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
      {participants.map((participant) => {
        // console.log('🎬 Rendering participant:', participant.identity);
        return (
          <UserCam
            key={participant.identity}
            participant={participant}
            isSelected={selectedUserId === participant.identity}
            onClick={() => onSelectUser(participant.identity)}
          />
        );
      })}

      {/* 빈 슬롯 */}
      {Array.from({ length: emptySlots }).map((_, idx) => (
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

LobbyVideoGrid.displayName = 'LobbyVideoGrid';

export default LobbyVideoGrid;