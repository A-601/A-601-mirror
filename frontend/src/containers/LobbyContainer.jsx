// src/containers/LobbyContainer.jsx
import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { LiveKitRoom, useRoomContext } from '@livekit/components-react'
import '@livekit/components-styles'

import LobbyHeader from '../components/Lobby/LobbyHeader'
import VideoGrid from '../components/Lobby/VideoGrid'
import ChatPanel from '../components/Lobby/ChatPanel'
import ControlBar from '../components/Lobby/ControlBar'
import EditRoomModal from '../components/modal/editRoomModal'
import { DeviceSettingModal } from '../components/modal/DeviceSettingModal'

import { socketService } from '../api/services/socket.service'
import { lobbyService } from '../api/services/lobby.service'
import { lobbyManager } from '../hooks/lobby/lobbyManager'
import { useRoomStore, useAppStore } from '../store'

// ============================================================
// Helper Functions
// ============================================================
const getRandomColor = (userId) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F']
  const index = userId ? userId.charCodeAt(0) % colors.length : 0
  return colors[index]
}

const getSessionUserId = () => {
  return sessionStorage.getItem('userId') || sessionStorage.getItem('user_id') || sessionStorage.getItem('id') || ''
}

// ============================================================
// LiveKitRoom 내부에서 RoomContext를 쓰기 위한 Content
// ============================================================
const RoomContent = ({
  roomInfo,
  participants,
  selectedUserId,
  onSelectUser,
  isChatOpen,
  onToggleChat,
  currentUserId,
  isHost,
  isReady,
  allReady,
  onDeviceSetting,
  onRoomSetting,
  onReadyToggle,
  onStartGame,
  onLeave,
  isEditRoomModalOpen,
  onCloseEditRoomModal,
  onSubmitEditRoom,
}) => {
  const room = useRoomContext()
  const [lkMessages, setLkMessages] = useState([])

  // LiveKit Data Channel 수신
  useEffect(() => {
    if (!room) return

    const decoder = new TextDecoder()

    const handleDataReceived = (payload, participant) => {
      try {
        const textData = payload instanceof Uint8Array ? decoder.decode(payload) : String(payload ?? '')
        const parsed = JSON.parse(textData)

        setLkMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}-${Math.random()}`,
            userId: participant?.identity || 'unknown',
            nickname: participant?.identity || '익명',
            message: parsed?.text ?? '',
            color: parsed?.color || '#FF6B6B',
          },
        ])
      } catch (e) {
        console.error('❌ dataReceived 처리 실패:', e)
      }
    }

    room.on('dataReceived', handleDataReceived)
    return () => {
      room.off('dataReceived', handleDataReceived)
    }
  }, [room])

  // LiveKit Data Channel 송신
  const handleSendMessage = useCallback(
    (text) => {
      if (!room) return
      const trimmed = String(text ?? '').trim()
      if (!trimmed) return

      const messageData = { text: trimmed, color: '#FF6B6B', timestamp: Date.now() }

      try {
        const encoder = new TextEncoder()
        const data = encoder.encode(JSON.stringify(messageData))

        room.localParticipant.publishData(data, { reliable: true })

        setLkMessages((prev) => [
          ...prev.slice(-99),
          {
            id: `${Date.now()}`,
            userId: currentUserId,
            nickname: '나',
            message: trimmed,
            color: '#FF6B6B',
          },
        ])
      } catch (e) {
        console.error('❌ 메시지 전송 실패:', e)
      }
    },
    [room, currentUserId]
  )

  return (
    <>
      <LobbyHeader title={roomInfo.title || '로비'} currentUsers={roomInfo.currentUsers} maxUsers={roomInfo.maxUsers} isHost={isHost} />

      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 180px)' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, transition: 'all 0.3s ease' }}>
          <VideoGrid
            participants={participants}
            maxPlayers={roomInfo.maxUsers}
            selectedUserId={selectedUserId}
            onSelectUser={onSelectUser}
          />

          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={allReady}
            onDeviceSetting={onDeviceSetting}
            onRoomSetting={onRoomSetting}
            onReadyToggle={onReadyToggle}
            onStartGame={onStartGame}
            onLeave={onLeave}
          />
        </div>

        <ChatPanel
          messages={lkMessages}
          isOpen={isChatOpen}
          onClose={onToggleChat}
          onSendMessage={handleSendMessage}
          currentUserId={currentUserId}
        />
      </div>

      {!isChatOpen && (
        <button
          onClick={onToggleChat}
          style={{
            position: 'fixed',
            right: 24,
            bottom: 24,
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: '#FF0000',
            border: 'none',
            boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
          }}
        >
          <MessageCircle size={24} color="#fff" />
        </button>
      )}

      <EditRoomModal isOpen={isEditRoomModalOpen} onClose={onCloseEditRoomModal} onSubmit={onSubmitEditRoom} currentTitle={roomInfo.title} />
    </>
  )
}

// ============================================================
// Main LobbyContainer
// ============================================================
const LobbyContainer = () => {
  const navigate = useNavigate()
  const { roomId: roomIdFromUrl } = useParams()

  // roomSlice (JoinBtn에서 setJoinInfo로 넣은 값)
  const roomIdFromStore = useRoomStore((s) => s.roomId)
  const liveKitUrl = useRoomStore((s) => s.liveKitUrl)
  const token = useRoomStore((s) => s.token)
  const joinPassword = useRoomStore((s) => s.joinPassword)
  const clearJoinInfo = useRoomStore((s) => s.clearJoinInfo)

  const roomId = roomIdFromUrl || roomIdFromStore

  // lobbySlice
  const roomInfo = useAppStore((s) => s.roomInfo)
  const setRoomInfo = useAppStore((s) => s.setRoomInfo) // ✅ fetchRoomInfo 성공 시 title 반영용
  const userList = useAppStore((s) => s.userList)
  const myUserId = useAppStore((s) => s.myUserId)
  const isGameStarted = useAppStore((s) => s.isGameStarted)
  const myRole = useAppStore((s) => s.myRole)
  const resetLobby = useAppStore((s) => s.resetLobby)
  const setMyUserId = useAppStore((s) => s.setMyUserId)

  // UI state (✅ 한 번만 선언)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false)
  const [isDeviceSettingModalOpen, setIsDeviceSettingModalOpen] = useState(false)

  // 방 메타
  const [roomMeta, setRoomMeta] = useState({ loaded: false, isPrivate: false })
  const connectAttemptKeyRef = useRef('')
  const didFetchInfoRef = useRef(false)

  // LiveKit serverUrl 변환
  const serverUrl = useMemo(() => {
    if (!liveKitUrl) return null
    return liveKitUrl.replace(/^ws:\/\//, 'http://').replace(/^wss:\/\//, 'https://')
  }, [liveKitUrl])

  // 방장 여부 / 준비 여부 / allReady
  const isHost = roomInfo.hostId === myUserId
  const myInfo = userList.find((u) => u.userId === myUserId)
  const isReady = myInfo?.isReady || false
  const allReady = roomInfo.status === 'ALLREADY'

  // VideoGrid participants 변환
  const participants = useMemo(
    () =>
      (userList || []).map((user) => ({
        id: user.userId,
        nickname: user.nickName,
        isLocal: user.userId === myUserId,
        isReady: user.isReady,
        status: user.status,
        color: getRandomColor(user.userId),
      })),
    [userList, myUserId]
  )

  // 1) 최초 진입/새로고침: 내 userId를 store에 세팅
  useEffect(() => {
    const userId = getSessionUserId()
    if (userId) setMyUserId(userId)
  }, [setMyUserId])

  // 2) 방 메타 확인
  useEffect(() => {
    if (!roomId) return

    const run = async () => {
      try {
        const canJoin = await lobbyManager.checkCanJoin(roomId)
        const isPrivate = Boolean(canJoin?.isPrivate)
        setRoomMeta({ loaded: true, isPrivate })
      } catch (err) {
        console.error('방 참가 가능 여부 조회 실패:', err)
        navigate('/main')
      }
    }

    run()
  }, [roomId, navigate])

  // 3) 방 정보 조회 (HTTP) — ✅ 성공 시 store 반영
  useEffect(() => {
    if (!roomId) return
    if (!roomMeta.loaded) return

    const jp = String(joinPassword ?? '').trim()

    if (roomMeta.isPrivate && !jp) {
      console.warn('[LobbyContainer] private room: joinPassword empty -> skip fetchRoomInfo (wait for pin)')
      return
    }

    const fetchKey = `${roomId}|${roomMeta.isPrivate}|${jp}`
    if (didFetchInfoRef.current === fetchKey) return
    didFetchInfoRef.current = fetchKey

    const fetchRoom = async () => {
      try {
        const info = await lobbyManager.fetchRoomInfo(roomId, jp)
        console.log('📦 room info fetched:', info)

        // ✅ title 반영되도록 store 업데이트
        // info 구조가 {title, maxUsers, isPrivate, pin ...} 이라면
        // setRoomInfo가 roomInfo 형태로 merge 해주는 로직이어야 안전합니다.
        setRoomInfo(info)
      } catch (err) {
        console.error('방 정보 조회 실패:', err)
        navigate('/main')
      }
    }

    fetchRoom()
  }, [roomId, roomMeta, joinPassword, navigate, setRoomInfo])

  // 4) STOMP 재연결 + 재구독
  useEffect(() => {
    if (!roomId) {
      navigate('/main')
      return
    }

    const accessToken = sessionStorage.getItem('access_token')
    const userId = getSessionUserId()

    if (!accessToken) {
      navigate('/main')
      return
    }

    if (!roomMeta.loaded) return

    const jp = String(joinPassword ?? '').trim()

    if (roomMeta.isPrivate && !jp) {
      console.warn('[LobbyContainer] private room: joinPassword empty -> wait for pin')
      return
    }

    if (socketService.isConnected) {
      lobbyService.enterLobby(roomId) // ✅ enterLobby(roomId)로 통일
      return
    }

    const attemptKey = `${roomId}|${Boolean(accessToken)}|${roomMeta.isPrivate}|${jp}`
    if (connectAttemptKeyRef.current === attemptKey) return
    connectAttemptKeyRef.current = attemptKey

    socketService.connect({
      accessToken,
      roomId,
      password: jp,
      onConnected: () => {
        console.log('✅ (LobbyContainer) WebSocket 재연결 성공')
        lobbyService.enterLobby(roomId) // ✅ 여기서도 userId 넘기지 않음
      },
      onError: (e) => {
        console.error('❌ (LobbyContainer) WebSocket 재연결 실패:', e)
      },
    })
  }, [roomId, joinPassword, navigate, roomMeta])

  // 5) LiveKit 정보 없으면 메인으로
  useEffect(() => {
    if (!serverUrl || !token) {
      navigate('/main')
    }
  }, [serverUrl, token, navigate])

  // 6) 게임 시작 감지
  useEffect(() => {
    if (isGameStarted) {
      console.log('🎮 게임 시작! 역할:', myRole)
      navigate('/game')
    }
  }, [isGameStarted, myRole, navigate])

  const handleSelectUser = useCallback((userId) => setSelectedUserId(userId), [])
  const handleToggleChat = useCallback(() => setIsChatOpen((prev) => !prev), [])

  // ✅ 기기 설정 모달
  const handleDeviceSetting = useCallback(() => {
    setIsDeviceSettingModalOpen(true)
  }, [])

  const handleCloseDeviceSettingModal = useCallback(() => {
    setIsDeviceSettingModalOpen(false)
  }, [])

  const handleCompleteDeviceSetting = useCallback(async ({ videoEnabled, audioEnabled }) => {
    // LiveKitRoom 컴포넌트를 쓰는 구조에서는 localParticipant 접근이 아래 방식으로 바로 안 될 수 있습니다.
    // 안전하게 처리하려면 "useRoomContext()"를 쓰는 컴포넌트 내부에서 처리하는게 베스트.
    // 일단 기존 코드 의도 유지: zustand에 room/localParticipant 저장돼있다는 가정 하에 진행
    try {
      const room = useRoomStore.getState().room
      const localParticipant = room?.localParticipant
      if (localParticipant) {
        await localParticipant.setCameraEnabled(Boolean(videoEnabled))
        await localParticipant.setMicrophoneEnabled(Boolean(audioEnabled))
        console.log('✅ 기기 설정 적용:', { videoEnabled, audioEnabled })
      } else {
        console.warn('⚠ localParticipant를 찾을 수 없습니다. room store 확인 필요')
      }

      setIsDeviceSettingModalOpen(false)
    } catch (error) {
      console.error('❌ 기기 설정 실패:', error)
      alert('기기 설정에 실패했습니다.')
    }
  }, [])

  const handleRoomSetting = useCallback(() => {
    setIsEditRoomModalOpen(true)
  }, [])

  const handleCloseEditRoomModal = useCallback(() => {
    setIsEditRoomModalOpen(false)
  }, [])

  const handleSubmitEditRoom = useCallback(
    async ({ maxUsers, isPrivate, pin }) => {
      const payload = {
        title: roomInfo.title,
        maxUsers: Number.parseInt(String(maxUsers), 10),
        isPrivate: Boolean(isPrivate),
        pin: Boolean(isPrivate) ? String(pin ?? '') : '',
      }

      await lobbyManager.updateRoom(payload)
      setIsEditRoomModalOpen(false)

      const jp = String(joinPassword ?? '').trim()
      await lobbyManager.fetchRoomInfo(roomId, jp)
    },
    [roomInfo.title, joinPassword, roomId]
  )

  const handleReadyToggle = useCallback(() => {
    if (!roomId) return
    lobbyService.toggleReady(roomId)
  }, [roomId])

  const handleStartGame = useCallback(() => {
    if (!roomId) return
    if (!allReady) return
    lobbyService.startGame(roomId)
  }, [roomId, allReady])

  const handleLeave = useCallback(() => {
    if (roomId) lobbyService.leaveRoom(roomId)
    resetLobby()
    clearJoinInfo()
    navigate('/main')
  }, [roomId, resetLobby, clearJoinInfo, navigate])

  if (!serverUrl || !token) {
    return (
      <div
        style={{
          width: '100%',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#FF0000', fontSize: 24, marginBottom: 16 }}>로딩 중...</h2>
        </div>
      </div>
    )
  }

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        background: 'transparent',
        padding: 16,
      }}
    >
      <LiveKitRoom
        video={true}
        audio={true}
        token={token}
        serverUrl={serverUrl}
        connect={true}
        data-lk-theme="default"
        style={{ height: '100%' }}
      >
        <RoomContent
          roomInfo={roomInfo}
          participants={participants}
          selectedUserId={selectedUserId}
          onSelectUser={handleSelectUser}
          isChatOpen={isChatOpen}
          onToggleChat={handleToggleChat}
          currentUserId={myUserId || 'unknown'}
          isHost={isHost}
          isReady={isReady}
          allReady={allReady}
          onDeviceSetting={handleDeviceSetting}
          onRoomSetting={handleRoomSetting}
          onReadyToggle={handleReadyToggle}
          onStartGame={handleStartGame}
          onLeave={handleLeave}
          isEditRoomModalOpen={isEditRoomModalOpen}
          onCloseEditRoomModal={handleCloseEditRoomModal}
          onSubmitEditRoom={handleSubmitEditRoom}
        />
      </LiveKitRoom>

      <DeviceSettingModal
        isOpen={isDeviceSettingModalOpen}
        onClose={handleCloseDeviceSettingModal}
        onComplete={handleCompleteDeviceSetting}
      />
    </div>
  )
}

export default LobbyContainer
