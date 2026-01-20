// src/components/Lobby/UserCam.jsx
import { memo } from 'react';
import { Card } from 'antd';
import { createStyles } from 'antd-style';
import { MicOff, Mic } from 'lucide-react';

/**
 * UserCam 스타일
 */
const useStyles = createStyles(() => ({
  root: {
    width: '100%',
    height: '100%',
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    borderRadius: 8,
    boxShadow: '0px 0px 26px #7a0606',
    border: '1px solid #FF0000',
    transition: 'all 0.3s',
    overflow: 'hidden',
    cursor: 'pointer',
    
    '&:hover': {
      borderColor: '#00BFFF',
      boxShadow: '0 4px 12px rgba(0, 191, 255, 0.5)',
    },
  },
  selected: {
    borderColor: '#00BFFF',
    boxShadow: '0 4px 20px rgba(0, 191, 255, 0.7)',
  },
}));

/**
 * Card body 스타일
 */
const cardBodyStyle = {
  padding: 0,
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
};

/**
 * 개별 유저 카메라 컴포넌트
 * 
 * @param {object} participant - 참가자 정보
 * @param {string} participant.id - 참가자 ID
 * @param {string} participant.nickname - 닉네임
 * @param {boolean} participant.isMicOn - 마이크 상태
 * @param {boolean} participant.isCamOn - 카메라 상태
 * @param {boolean} participant.isLocal - 로컬 사용자 여부
 * @param {boolean} isSelected - 선택 상태
 * @param {function} onClick - 클릭 핸들러
 */
const UserCam = memo(({ participant, isSelected = false, onClick }) => {
  const { styles, cx } = useStyles();
  const { nickname, isMicOn } = participant;

  return (
    <Card
      className={cx(styles.root, isSelected && styles.selected)}
      styles={{ body: cardBodyStyle }}
      onClick={onClick}
    >
      {/* 카메라 영역 */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)',
          position: 'relative',
        }}
      >
        {/* TODO: 실제 비디오 스트림 연결 */}
        {/* <video ref={videoRef} autoPlay playsInline /> */}

        {/* 마이크 상태 아이콘 */}
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            background: isMicOn ? 'rgba(0, 191, 255, 0.8)' : 'rgba(255, 0, 0, 0.8)',
            borderRadius: 4,
            padding: '4px 6px',
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}
        >
          {isMicOn ? (
            <Mic size={14} color="#fff" />
          ) : (
            <MicOff size={14} color="#fff" />
          )}
        </div>
      </div>

      {/* 닉네임 영역 */}
      <div
        style={{
          padding: '8px 12px',
          borderTop: '1px solid rgba(255, 0, 0, 0.3)',
          background: 'rgba(0, 0, 0, 0.5)',
        }}
      >
        <span style={{ color: '#fff', fontSize: 14 }}>{nickname}</span>
      </div>
    </Card>
  );
});

UserCam.displayName = 'UserCam';

export default UserCam;
