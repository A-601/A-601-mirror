
// import { memo, useEffect } from 'react';
// import {
//   useParticipants,
//   useLocalParticipant,
// } from '@livekit/components-react';
// import UserCam from './UserCam';

// const LobbyVideoGrid = memo(({ maxPlayers = 6, selectedUserId, onSelectUser }) => {
//   // ⭐ LiveKit hooks 사용
//   const participants = useParticipants();
//   const localParticipant = useLocalParticipant();
  
//   const gridCols = maxPlayers === 6 ? 3 : 4;
//   const emptySlots = Math.max(0, maxPlayers - participants.length);

//   return (
//     <div
//       style={{
//         flex: 1,
//         display: 'grid',
//         gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
//         gridTemplateRows: 'repeat(2, 1fr)',
//         gap: 12,
//       }}
//     >
//       {/* 참가자 카메라 */}
//       {participants.map((participant) => {
//         // console.log('🎬 Rendering participant:', participant.identity);
//         return (
//           <UserCam
//             key={participant.identity}
//             participant={participant}
//             isSelected={selectedUserId === participant.identity}
//             onClick={() => onSelectUser(participant.identity)}
//           />
//         );
//       })}

//       {/* 빈 슬롯 */}
//       {Array.from({ length: emptySlots }).map((_, idx) => (
//         <div
//           key={`empty-${idx}`}
//           style={{
//             background: 'rgba(26, 26, 46, 0.5)',
//             borderRadius: 8,
//             border: '2px dashed rgba(255, 0, 0, 0.3)',
//             display: 'flex',
//             alignItems: 'center',
//             justifyContent: 'center',
//             color: '#4b5563',
//             fontSize: 14,
//           }}
//         >
//           대기 중...
//         </div>
//       ))}
//     </div>
//   );
// });

// LobbyVideoGrid.displayName = 'LobbyVideoGrid';

// export default LobbyVideoGrid;

import { useParticipants } from '@livekit/components-react'
import { memo } from 'react'
import { useAppStore } from '../../store'
import UserCam from './UserCam'

const LobbyVideoGrid = memo(({ maxPlayers = 6, selectedUserId, onSelectUser }) => {
  const participants = useParticipants()
  const roomInfo = useAppStore((s) => s.roomInfo) 
  // roomInfo가 있어야 방장은 준비한 참가자의 보라색 효과로 변하는 것을 피할 수 있음
  const userList = useAppStore((s) => s.userList)

  const gridCols = maxPlayers === 6 ? 3 : 4
  const emptySlots = Math.max(0, maxPlayers - participants.length)
  

  const getIsReady = (identity) => {
      const user = userList.find(
        (u) => 
          u.userId === identity || 
          u.nickName === identity ||
          String(u.userId) === identity
      )
      // 방장이면 준비 상태 표시 안 함
      if (user?.userId === roomInfo?.hostId || String(user?.userId) === String(roomInfo?.hostId)) {
        return false
      }
      return user?.isReady ?? false
    }

  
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
      {participants.map((participant) => (
        <UserCam
          key={participant.identity}
          participant={participant}
          isSelected={selectedUserId === participant.identity}
          isReady={getIsReady(participant.identity)}  // ✅ 추가
          onClick={() => onSelectUser(participant.identity)}
        />
      ))}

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
  )
})

LobbyVideoGrid.displayName = 'LobbyVideoGrid'
export default LobbyVideoGrid