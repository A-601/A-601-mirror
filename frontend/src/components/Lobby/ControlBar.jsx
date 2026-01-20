// src/components/Lobby/ControlBar.jsx
import { memo, useCallback } from 'react';

/**
 * 컨트롤 버튼 스타일 설정
 */
const BUTTON_STYLES = {
  primary: {
    background: '#ad8283',
    border: '2px solid #870D0F',
  },
  secondary: {
    background: '#870D0F',
    border: '2px solid #870D0F',
  },
  danger: {
    background: '#ad8283',
    border: '2px solid #870D0F',
  },
};

/**
 * 개별 컨트롤 버튼 컴포넌트
 */
const ControlButton = memo(({ label, variant = 'primary', onClick, disabled = false }) => {
  const style = BUTTON_STYLES[variant] || BUTTON_STYLES.primary;

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '12px 20px',
        ...style,
        borderRadius: 8,
        color: '#fff',
        fontSize: 20,
        fontWeight: 500,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.2s',
      }}
    >
      {label}
    </button>
  );
});

ControlButton.displayName = 'ControlButton';

/**
 * 컨트롤 바 컴포넌트
 * 
 * @param {boolean} isHost - 방장 여부
 * @param {boolean} isReady - 준비 상태
 * @param {boolean} allReady - 모든 참가자 준비 완료 여부
 * @param {function} onDeviceSetting - 기기 세팅 클릭 핸들러
 * @param {function} onRoomSetting - 방 세팅 클릭 핸들러 (방장 전용)
 * @param {function} onReadyToggle - Ready 토글 핸들러
 * @param {function} onStartGame - 게임 시작 핸들러 (방장 전용)
 * @param {function} onLeave - 나가기 핸들러
 */
const ControlBar = memo(({ 
  isHost = false,
  isReady = false,
  allReady = false,
  onDeviceSetting,
  onRoomSetting,
  onReadyToggle,
  onStartGame,
  onLeave
}) => {
  /**
   * Ready/Start 버튼 클릭 핸들러
   */
  const handleReadyOrStart = useCallback(() => {
    if (isHost) {
      // 방장: 게임 시작
      if (onStartGame) onStartGame();
    } else {
      // 일반 참가자: Ready 토글
      if (onReadyToggle) onReadyToggle();
    }
  }, [isHost, onStartGame, onReadyToggle]);

  /**
   * Ready/Start 버튼 라벨
   */
  const getReadyButtonLabel = () => {
    if (isHost) {
      return allReady ? 'Start' : 'Start (대기중)';
    }
    return isReady ? 'Ready 취소' : 'Ready';
  };

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 12,
        padding: '16px 0',
      }}
    >
      {/* 기기 세팅 */}
      <ControlButton 
        label="기기 세팅" 
        variant="primary"
        onClick={onDeviceSetting}
      />

      {/* 방 세팅 (방장만) */}
      {isHost && (
        <ControlButton 
          label="방 세팅" 
          variant="primary"
          onClick={onRoomSetting}
        />
      )}

      {/* Ready / Start */}
      <ControlButton 
        label={getReadyButtonLabel()}
        variant="secondary"
        onClick={handleReadyOrStart}
        disabled={isHost && !allReady}
      />

      {/* 나가기 */}
      <ControlButton 
        label="나가기" 
        variant="danger"
        onClick={onLeave}
      />
    </div>
  );
});

ControlBar.displayName = 'ControlBar';

export default ControlBar;
