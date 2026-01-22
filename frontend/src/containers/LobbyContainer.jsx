import { useState, useCallback, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { LiveKitRoom, useRoomContext } from '@livekit/components-react'
import '@livekit/components-styles'

import LobbyHeader from '../components/Lobby/LobbyHeader'
import VideoGrid from '../components/Lobby/VideoGrid'
import ChatPanel from '../components/Lobby/ChatPanel'
import ControlBar from '../components/Lobby/ControlBar'
import EditRoomModal from '../components/modal/editRoomModal'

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
  return (
    sessionStorage.getItem('userId') ||
    sessionStorage.getItem('user_id') ||
    sessionStorage.getItem('id') ||
    ''
  )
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
      <LobbyHeader
        title={roomInfo.title || '로비'}
        currentUsers={roomInfo.currentUsers}
        maxUsers={roomInfo.maxUsers}
        isHost={isHost}
      />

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

      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={onCloseEditRoomModal}
        onSubmit={onSubmitEditRoom}
        currentTitle={roomInfo.title}
      />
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

  // 실제 roomId는 URL 우선, 없으면 store fallback
  const roomId = roomIdFromUrl || roomIdFromStore

  // lobbySlice
  const roomInfo = useAppStore((s) => s.roomInfo)
  const userList = useAppStore((s) => s.userList)
  const myUserId = useAppStore((s) => s.myUserId)
  const isGameStarted = useAppStore((s) => s.isGameStarted)
  const myRole = useAppStore((s) => s.myRole)
  const resetLobby = useAppStore((s) => s.resetLobby)
  const setMyUserId = useAppStore((s) => s.setMyUserId)

  // UI state
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false)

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

  // 2) 새로고침/직접 URL 진입 대비: STOMP 재연결 + (방/개인) 재구독
  useEffect(() => {
    if (!roomId) {
      // roomId가 없으면 로비에 있을 수 없음
      navigate('/main')
      return
    }

    const accessToken = sessionStorage.getItem('access_token')
    const userId = getSessionUserId()

    if (!accessToken) {
      navigate('/main')
      return
    }

    // ✅ 연결이 이미 되어있으면 subscribe만 보장
    if (socketService.isConnected) {
      lobbyService.enterLobby(roomId, userId)
      return
    }

    // ✅ 연결이 끊겨있으면 재연결
    socketService.connect({
      accessToken,
      roomId,
      password: joinPassword || '',
      onConnected: () => {
        console.log('✅ (LobbyContainer) WebSocket 재연결 성공')
        lobbyService.enterLobby(roomId, userId)
      },
      onError: (e) => {
        console.error('❌ (LobbyContainer) WebSocket 재연결 실패:', e)
      },
    })
  }, [roomId, joinPassword, navigate])

  // 3) 방 정보 조회 (HTTP)
  useEffect(() => {
    if (!roomId) return

    const fetchRoom = async () => {
      try {
        // lobbyManager 내부가 roomId를 store나 params에서 가져가는 구조일 수 있어 그대로 호출
        const info = await lobbyManager.fetchRoomInfo()
        console.log('📦 room info fetched:', info)
      } catch (err) {
        console.error('방 정보 조회 실패:', err)
        navigate('/main')
      }
    }

    fetchRoom()
  }, [roomId, navigate])

  // 4) LiveKit 정보 없으면 메인으로
  useEffect(() => {
    if (!serverUrl || !token) {
      navigate('/main')
    }
  }, [serverUrl, token, navigate])

  // 5) 게임 시작 감지
  useEffect(() => {
    if (isGameStarted) {
      console.log('🎮 게임 시작! 역할:', myRole)
      navigate('/game')
    }
  }, [isGameStarted, myRole, navigate])

  const handleSelectUser = useCallback((userId) => setSelectedUserId(userId), [])
  const handleToggleChat = useCallback(() => setIsChatOpen((prev) => !prev), [])

  const handleDeviceSetting = useCallback(() => {
    console.log('기기 세팅 클릭')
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

      // 필요 시 재조회
      await lobbyManager.fetchRoomInfo()
    },
    [roomInfo.title]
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
          background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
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
        background: 'linear-gradient(135deg, #0a0a0f 0%, #1a0a1a 50%, #0a0a0f 100%)',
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
    </div>
  )
}

export default LobbyContainer
