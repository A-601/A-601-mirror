import { memo, useCallback } from 'react';
import { useLocalParticipant } from '@livekit/components-react';
import { Video, VideoOff, Settings, LogOut, Play, CheckCircle } from 'lucide-react';

/**
 * 버튼 스타일 설정 (기존 디자인 유지)
 */
const BUTTON_STYLES = {
  primary: { background: '#ad8283', border: '2px solid #870D0F' },
  secondary: { background: '#870D0F', border: '2px solid #870D0F' },
  danger: { background: '#444', border: '2px solid #222' },
  active: { background: '#870D0F', border: '2px solid #870D0F' },
  muted: { background: '#555', border: '2px solid #333' },
};

/**
 * 공통 컨트롤 버튼 컴포넌트
 */
const ControlButton = memo(({ label, icon: Icon, variant = 'primary', onClick, disabled = false }) => {
  const style = BUTTON_STYLES[variant] || BUTTON_STYLES.primary;

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '12px 24px',
        ...style,
        borderRadius: 12,
        color: '#fff',
        fontSize: 18,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
      }}
    >
      {Icon && <Icon size={22} />}
      {label}
    </button>
  );
});

ControlButton.displayName = 'ControlButton';

/**
 * 메인 컨트롤 바 컴포넌트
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
  // ⭐ LiveKit Hook 사용
  const { localParticipant } = useLocalParticipant();
  const isCameraEnabled = localParticipant?.isCameraEnabled ?? false;

  // ⭐ 비디오 토글 핸들러 (마이크 대신 비디오)
  const toggleCamera = useCallback(async () => {
    if (!localParticipant) return;
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
      console.log(isCameraEnabled ? '📹 카메라 OFF' : '📹 카메라 ON');
    } catch (error) {
      console.error('❌ 카메라 토글 실패:', error);
    }
  }, [localParticipant, isCameraEnabled]);

  // Ready/Start 버튼 클릭 핸들러
  const handleReadyOrStart = useCallback(() => {
    if (isHost) {
      if (allReady && onStartGame) onStartGame();
    } else {
      if (onReadyToggle) onReadyToggle();
    }
  }, [isHost, allReady, onStartGame, onReadyToggle]);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 16,
        padding: '24px 0',
        width: '100%',
      }}
    >
      {/* ⭐ 1. 비디오 토글 버튼 (마이크 버튼 대체) */}
      <ControlButton 
        label={isCameraEnabled ? "Video On" : "Video Off"} 
        icon={isCameraEnabled ? Video : VideoOff}
        variant={isCameraEnabled ? "active" : "muted"}
        onClick={toggleCamera}
      />

      {/* 2. 기기 세팅 */}
      <ControlButton 
        label="기기 설정" 
        icon={Settings}
        variant="primary"
        onClick={onDeviceSetting}
      />

      {/* 3. 방 세팅 (방장 전용) */}
      {isHost && (
        <ControlButton 
          label="방 설정" 
          icon={Settings}
          variant="primary"
          onClick={onRoomSetting}
        />
      )}

      {/* 4. Ready / Start 버튼 */}
      <ControlButton 
        label={isHost ? (allReady ? "게임 시작" : "대기 중...") : (isReady ? "준비 완료" : "준비")}
        icon={isHost ? Play : CheckCircle}
        variant="secondary"
        onClick={handleReadyOrStart}
        disabled={isHost && !allReady}
      />

      {/* 5. 나가기 */}
      <ControlButton 
        label="나가기" 
        icon={LogOut}
        variant="danger"
        onClick={onLeave}
      />
    </div>
  );
});

ControlBar.displayName = 'ControlBar';

export default ControlBar;