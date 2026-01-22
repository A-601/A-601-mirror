
import { memo, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { mainManagers } from '../../hooks/main/mainManager'
import { useRoomStore } from '../../store/useRoomStore'
import { useAppStore } from '../../store'                          // 🆕 추가
import { socketService } from '../../api/services/socket.service'  // 🆕 추가
import { lobbyService } from '../../api/services/lobby.service'    // 🆕 추가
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

  const setJoinInfo = useRoomStore((s) => s.setJoinInfo)
  const setMyUserId = useAppStore((s) => s.setMyUserId)  // 🆕 추가

  const [pinOpen, setPinOpen] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  const doJoinFlow = useCallback(
    async (password) => {
      if (config.disabled) return
      if (!roomId) return

      if (isJoining) return
      setIsJoining(true)

      try {
        if (isPrivate) {
          onOpenPrivateJoin?.({ roomId, title })
          return
        }

        // 2) 참가 정보 요청
        const res = await mainManagers.joinRoom({ roomId, password })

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

        // 🆕 4) WebSocket 연결
        const accessToken = sessionStorage.getItem('access_token')
        // const userId = sessionStorage.getItem('userId')
        // 🆕 디버깅용 로그 추가
console.log('🔑 연결 정보:', {
  accessToken: accessToken ? '있음' : '❌ 없음',
  
  roomId: res.roomId,
})
 

        socketService.connect({
          accessToken,
          roomId: res.roomId,
          password,
          onConnected: () => {
            console.log('✅ WebSocket 연결 성공!')
            lobbyService.enterLobby(res.roomId)
            navigate(`/lobby/${res.roomId}`)
          },
          onError: (error) => {
            console.error('❌ WebSocket 연결 실패:', error)
            message.error('서버 연결 실패')
            setIsJoining(false)
          },
        })

      } catch (err) {
        message.error(err?.message || '방 참가 실패')
        setIsJoining(false)  // 🆕 catch에서도 리셋
      }
      // 🆕 finally 제거 (onConnected에서 navigate 후 자동 언마운트)
    },
    [config.disabled, roomId, navigate, setJoinInfo, setMyUserId]
  )

  const handleClick = useCallback(() => {
    if (config.disabled) return
    if (isJoining) return

    if (isPrivate) {
      setPinOpen(true)
      return
    }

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
        {isJoining ? '연결중...' : config.label}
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
