// // src/components/common/RoomCardItem.jsx
// import { Card } from 'antd';
// import { createStyles } from 'antd-style';
// import { Lock, Users, Unlock } from 'lucide-react';
// import JoinBtn from './JoinBtn';
// const { Meta } = Card;

// const useStyles = createStyles(({ token }) => ({
//   root: {
//     width: "100%",
//     background: 'none',
//     borderRadius: 8,
//     boxShadow: '0 4px 12px rgba(255, 0, 0, 0.3)',
//     border: '1px solid #FF0000',
//     transition: 'all 0.3s',
//     '&:hover': {
//       borderColor: '#140985',
//       boxShadow: '0 4px 12px #360d9c',
//     }
//   },
// }));

// const stylesCardMeta = {
//   title: {
//     color: '#ffffff',
//     fontSize: '18px',
//     fontWeight: 500,
//   },
//   description: {
//     color: '#9ca3af',
//   },
// };

// /**
//  * 개별 방 카드 UI 컴포넌트
//  */
// const RoomCardItem = ({ title, currUsers = 5, maxUsers = 8, isPrivate = false, status = 'WAITING' }) => {
//   const { styles: classNames } = useStyles();

//   return (
//     <Card
//       classNames={classNames}
//       bodyStyle={{ 
//         padding: '16px',
//         display: 'flex',
//         justifyContent: 'space-between',
//         alignItems: 'center'
//       }}
//     >
//       <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
//         {isPrivate && <Lock size={20} color="#9ca3af" /> || <Unlock size={20} color="#9ca3af"/>}
//         <Meta 
//           styles={stylesCardMeta} 
//           title={title}
//         />
//       </div>
      
//       <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
//         {/* 인원 표시 */}
//         <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}>
//           <span style={{ fontSize: '18px', fontFamily: 'monospace', fontWeight: 600 }}>
//             {currUsers}/{maxUsers}
//           </span>
//           <Users size={20} />
//         </div>
        
        
//         <JoinBtn status ={status} ></JoinBtn>
//       </div>
//     </Card>
//   );
// };

// export default RoomCardItem;

// src/components/common/RoomCardItem.jsx
import { memo } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { Lock, Users, Unlock } from 'lucide-react';
import JoinBtn from './JoinBtn';

const { Meta } = Card;

/**
 * 카드 스타일 정의
 * createStyles를 컴포넌트 외부에 정의하여 매 렌더링마다 재생성 방지
 */
const useStyles = createStyles(() => ({
  root: {
    width: '100%',
    background: 'linear-gradient(135deg, #1a0a0a 0%, #2a1515 100%)',
    borderRadius: 8,
    boxShadow: '0 4px 12px rgba(255, 0, 0, 0.3)',
    border: '1px solid #FF0000',
    transition: 'all 0.3s ease',
    
    '&:hover': {
      borderColor: '#140985',
      boxShadow: '0 4px 12px #360d9c',
      transform: 'translateY(-2px)',
    },
  },
}));

/**
 * Meta 컴포넌트 스타일 (정적 객체로 분리)
 */
const stylesCardMeta = {
  title: {
    color: '#ffffff',
    fontSize: '18px',
    fontWeight: 500,
  },
  description: {
    color: '#9ca3af',
  },
};

/**
 * Card body 스타일 (정적 객체로 분리하여 매 렌더링마다 새 객체 생성 방지)
 */
const cardBodyStyle = {
  padding: '16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

/**
 * 개별 방 카드 UI 컴포넌트
 * 
 * @param {string} roomId - 방 고유 ID (UUID)
 * @param {string} title - 방 제목
 * @param {number} currUsers - 현재 인원 수
 * @param {number} maxUsers - 최대 인원 수
 * @param {boolean} isPrivate - 비공개 여부
 * @param {string} status - 방 상태 ('WAITING' | 'INGAME' | 'FULL')
 * 
 * @optimization
 * - memo로 감싸서 props가 변경될 때만 리렌더링
 * - 스타일 객체들을 컴포넌트 외부에 정적으로 정의
 * - inline 스타일 최소화
 * 
 * 실시간 게임에서 방 목록이 자주 업데이트되더라도
 * 변경되지 않은 카드는 리렌더링하지 않음
 */
const RoomCardItem = memo(({ 
  roomId,
  title, 
  currUsers = 0, 
  maxUsers = 8, 
  isPrivate = false, 
  status = 'WAITING' 
}) => {
  const { styles: classNames } = useStyles();

  return (
    <Card
      classNames={classNames}
      styles={{ body: cardBodyStyle }}
    >
      {/* 왼쪽: 잠금 아이콘 + 방 제목 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isPrivate ? (
          <Lock size={20} color="#9ca3af" />
        ) : (
          <Unlock size={20} color="#9ca3af" />
        )}
        <Meta 
          styles={stylesCardMeta} 
          title={title}
        />
      </div>
      
      {/* 오른쪽: 인원 수 + 참가 버튼 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {/* 인원 표시 */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          color: '#ef4444' 
        }}>
          <span style={{ 
            fontSize: '18px', 
            fontFamily: 'monospace', 
            fontWeight: 600 
          }}>
            {currUsers}/{maxUsers}
          </span>
          <Users size={20} />
        </div>
        
        {/* 참가 버튼 */}
        <JoinBtn roomId={roomId} status={status} isPrivate={isPrivate} />
      </div>
    </Card>
  );
});

RoomCardItem.displayName = 'RoomCardItem';

export default RoomCardItem;
