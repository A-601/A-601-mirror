import { memo, useCallback } from 'react'
import { useLocalParticipant } from '@livekit/components-react'
import { Video, VideoOff, Settings, LogOut, Play, CheckCircle } from 'lucide-react'

const BUTTON_STYLES = {
  primary: { background: '#ad8283', border: '2px solid #870D0F' },
  secondary: { background: '#870D0F', border: '2px solid #870D0F' },
  danger: { background: '#444', border: '2px solid #222' },
  active: { background: '#870D0F', border: '2px solid #870D0F' },
  muted: { background: '#555', border: '2px solid #333' },
}

const ControlButton = memo(({ label, icon: Icon, variant = 'primary', onClick, disabled = false }) => {
  const style = BUTTON_STYLES[variant] || BUTTON_STYLES.primary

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
  )
})

ControlButton.displayName = 'ControlButton'

const ControlBar = memo(({
  isHost = false,
  isReady = false,
  allReady = false,
  onDeviceSetting,
  onRoomSetting,
  onReadyToggle,
  onStartGame,
  onLeave,
}) => {
  const { localParticipant } = useLocalParticipant()
  const isCameraEnabled = localParticipant?.isCameraEnabled ?? false

  const toggleCamera = useCallback(async () => {
    if (!localParticipant) return
    await localParticipant.setCameraEnabled(!isCameraEnabled)
  }, [localParticipant, isCameraEnabled])

  const handleReadyOrStart = useCallback(() => {
    if (isHost) {
      if (allReady && onStartGame) onStartGame()
    } else {
      if (onReadyToggle) onReadyToggle()
    }
  }, [isHost, allReady, onStartGame, onReadyToggle])

  return (
    <div
      className="
        relative z-10
        w-[900px] h-[70px]
        !mx-auto
        border border-[#ff0000]
        rounded-[18px]
        shadow-[inset_0_0_40px_1px_rgba(255,0,0,0.35)]
        flex items-center justify-center
      "
    >
      
      {/* 기존 컨트롤 영역 */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 16,
          width: '100%',
        }}
      >
        <ControlButton
          label={isCameraEnabled ? 'Video On' : 'Video Off'}
          icon={isCameraEnabled ? Video : VideoOff}
          variant={isCameraEnabled ? 'active' : 'muted'}
          onClick={toggleCamera}
        />

        <ControlButton
          label="기기 설정"
          icon={Settings}
          variant="primary"
          onClick={onDeviceSetting}
        />

        {isHost && (
          <ControlButton
            label="방 설정"
            icon={Settings}
            variant="primary"
            onClick={onRoomSetting}
          />
        )}

        <ControlButton
          label={isHost ? (allReady ? '게임 시작' : '대기 중...') : (isReady ? '준비 완료' : '준비')}
          icon={isHost ? Play : CheckCircle}
          variant="secondary"
          onClick={handleReadyOrStart}
          disabled={isHost && !allReady}
        />

        <ControlButton
          label="나가기"
          icon={LogOut}
          variant="danger"
          onClick={onLeave}
        />
      </div>
    </div>
  )
})

ControlBar.displayName = 'ControlBar'
export default ControlBar
