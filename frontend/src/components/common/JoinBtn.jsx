// src/components/common/JoinBtn.jsx
import { memo, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { mainManagers } from '../../hooks/main/mainManager'
import { useRoomStore } from '../../store/useRoomStore'
import JoinPrivateModal from '../../components/modal/joinRoomModal'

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

const JoinBtn = memo(({ roomId, status = 'WAITING', isPrivate = false }) => {
  const navigate = useNavigate()
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.WAITING

  const setJoinInfo = useRoomStore((s) => s.setJoinInfo)

  const [pinOpen, setPinOpen] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  const doJoinFlow = useCallback(
    async (password) => {
      if (config.disabled) return
      if (!roomId) return message.error('roomId가 없습니다.')

      setIsJoining(true)
      try {
        // 1) 참가 가능 여부 체크
        const check = await mainManagers.checkCanJoin(roomId)
        if (!check?.canJoin) {
          message.warning('현재 참가할 수 없는 방입니다.')
          return
        }

        // 2) 참가 정보 요청
        const res = await mainManagers.joinRoom({ roomId, password })

        // 서버 명세: message로 상태 구분
        if (res?.message !== '참가 성공') {
          message.warning(res?.message || '참가할 수 없습니다.')
          return
        }

        // 3) zustand 저장
        setJoinInfo({
          roomId: res.roomId,
          liveKitUrl: res.liveKitUrl,
          token: res.token,
        })

        // 4) 로비로 이동 (✅ roomId 문자열 치환)
        navigate(`/lobby/${res.roomId}`)
      } catch (err) {
        message.error(err?.message || '방 참가 실패')
      } finally {
        setIsJoining(false)
      }
    },
    [config.disabled, roomId, navigate, setJoinInfo]
  )

  const handleClick = useCallback(() => {
    if (config.disabled) return
    if (isJoining) return

    // 비공개방이면 PIN 모달
    if (isPrivate) {
      setPinOpen(true)
      return
    }

    // 공개방이면 password=""
    doJoinFlow('')
  }, [config.disabled, isJoining, isPrivate, doJoinFlow])

  return (
    <>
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

      <JoinPrivateModal
        isOpen={pinOpen}
        onClose={() => setPinOpen(false)}
        onSubmit={({ pin }) => {
          setPinOpen(false)
          doJoinFlow(pin)
        }}
    />
    </>
  )
})

JoinBtn.displayName = 'JoinBtn'
export default JoinBtn
