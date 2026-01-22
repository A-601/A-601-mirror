// src/components/common/RoomCardItem.jsx
import { memo } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { Lock, Users, Unlock } from 'lucide-react';
import JoinBtn from './JoinBtn';

const { Meta } = Card;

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

const stylesCardMeta = {
  title: { color: '#ffffff', fontSize: '18px', fontWeight: 500 },
  description: { color: '#9ca3af' },
};

const cardBodyStyle = {
  padding: '16px',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
};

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
  const { styles: classNames } = useStyles();

  return (
    <Card classNames={classNames} styles={{ body: cardBodyStyle }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isPrivate ? <Lock size={20} color="#9ca3af" /> : <Unlock size={20} color="#9ca3af" />}
        <Meta styles={stylesCardMeta} title={title} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444' }}>
          <span style={{ fontSize: '18px', fontFamily: 'monospace', fontWeight: 600 }}>
            {currUsers}/{maxUsers}
          </span>
          <Users size={20} />
        </div>

        <JoinBtn
          roomId={roomId}
          title={title}
          status={status}
          isPrivate={isPrivate}
          onJoinPublic={onJoinPublic}
          onOpenPrivateJoin={onOpenPrivateJoin}
        />
      </div>
    </Card>
  );
});

RoomCardItem.displayName = 'RoomCardItem';
export default RoomCardItem;
