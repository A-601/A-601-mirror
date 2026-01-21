// src/components/common/JoinBtn.jsx
import { memo, useCallback, useState } from 'react'

const STATUS_CONFIG = {
  WAITING: { label: '승선', backgroundColor: '#dc2626', cursor: 'pointer', disabled: false },
  INGAME: { label: '진행중', backgroundColor: '#4b5563', cursor: 'not-allowed', disabled: true },
  FULL: { label: '만원', backgroundColor: '#4b5563', cursor: 'not-allowed', disabled: true },
}

const baseButtonStyle = {
  padding: '8px 24px',
  borderRadius: '8px',
  border: 'none',
  color: 'white',
  fontWeight: 'bold',
  transition: 'all 0.2s',
  fontSize: '14px',
}

const JoinBtn = memo(
  ({
    roomId,
    title,
    status = 'WAITING',
    isPrivate = false,
    onJoinPublic,        
    onOpenPrivateJoin,   
  }) => {
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.WAITING
    const [isJoining, setIsJoining] = useState(false)

    const handleClick = useCallback(async () => {
      if (config.disabled) return
      if (!roomId) return

      if (isJoining) return
      setIsJoining(true)

      try {
        if (isPrivate) {
          onOpenPrivateJoin?.({ roomId, title })
          return
        }

        // 공개방은 바로 조인 플로우 실행(상위 doJoinFlow)
        await onJoinPublic?.(roomId)
      } finally {
        setIsJoining(false)
      }
    }, [config.disabled, isJoining, isPrivate, roomId, title, onJoinPublic, onOpenPrivateJoin])

    return (
      <button
        onClick={handleClick}
        disabled={config.disabled || isJoining}
        style={{
          ...baseButtonStyle,
          backgroundColor: config.backgroundColor,
          cursor: config.disabled ? 'not-allowed' : 'pointer',
          opacity: isJoining ? 0.7 : 1,
        }}
      >
        {isJoining ? '처리중...' : config.label}
      </button>
    )
  }
)

JoinBtn.displayName = 'JoinBtn'
export default JoinBtn
