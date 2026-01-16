// src/components/common/RoomCardItem.jsx
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { Lock, Users, Unlock } from 'lucide-react';
import JoinBtn from './JoinBtn';
const { Meta } = Card;

const useStyles = createStyles(({ token }) => ({
  root: {
    width: "100%",
    background: 'none',
    borderRadius: 8,
    boxShadow: '0 4px 12px rgba(255, 0, 0, 0.3)',
    border: '1px solid #FF0000',
    transition: 'all 0.3s',
    '&:hover': {
      borderColor: '#140985',
      boxShadow: '0 4px 12px #360d9c',
    }
  },
}));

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
 * 개별 방 카드 UI 컴포넌트
 */
const RoomCardItem = ({ title, currUsers = 5, maxUsers = 8, isPrivate = false, status = 'WAITING' }) => {
  const { styles: classNames } = useStyles();

  return (
    <Card
      classNames={classNames}
      bodyStyle={{ 
        padding: '16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isPrivate && <Lock size={20} color="#9ca3af" /> || <Unlock size={20} color="#9ca3af"/>}
        <Meta 
          styles={stylesCardMeta} 
          title={title}
        />
      </div>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        {/* 인원 표시 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}>
          <span style={{ fontSize: '18px', fontFamily: 'monospace', fontWeight: 600 }}>
            {currUsers}/{maxUsers}
          </span>
          <Users size={20} />
        </div>
        
        
        <JoinBtn status ={status} ></JoinBtn>
      </div>
    </Card>
  );
};

export default RoomCardItem;