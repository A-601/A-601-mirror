// BeforeGameContainer.jsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import ControlBar from '../components/Lobby/ControlBar'
import LobbyHeader from '../components/Lobby/LobbyHeader'
import EditRoomModal from '../components/modal/editRoomModal'

import VideoChatLayout from '../components/common/VideoChatLayout'
import { useLiveKitChat } from '../hooks/lobby/useLiveKitChat'
import { useParticipants } from '../hooks/lobby/useParticipants'

import { lobbyService } from '../api/services/lobby.service'
import { lobbyManager } from '../hooks/lobby/lobbyManager'
import { useAppStore, useRoomStore } from '../store'

export default function BeforeGameContainer({ roomId }) {
  const navigate = useNavigate()
  const { participants, myUserId, roomInfo } = useParticipants()
  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myUserId || 'unknown',
  })

  const joinPassword = useRoomStore((s) => s.joinPassword)

  const userList = useAppStore((s) => s.userList)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(true)

  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false)

  const isHost = roomInfo.hostId === myUserId
  const myInfo = userList.find((u) => u.userId === myUserId)
  const isReady = myInfo?.isReady || false

  // ✅ 서버 status 의존 X: userList 기반으로 전원 준비 직접 계산
  const allReady = useMemo(() => {
    const hostId = String(roomInfo.hostId ?? '').trim()
    const list = Array.isArray(userList) ? userList : []

    const nonHostUsers = list.filter((u) => String(u?.userId ?? '').trim() !== hostId)

    // 방장만 있는 방이면 시작 불가(원하면 true로 바꿔도 됨)
    if (nonHostUsers.length === 0) return false

    return nonHostUsers.every((u) => Boolean(u?.isReady))
  }, [roomInfo.hostId, userList])

  const handleSelectUser = useCallback((userId) => setSelectedUserId(userId), [])
  const handleToggleChat = useCallback(() => setIsChatOpen((p) => !p), [])

  const handleRoomSetting = useCallback(() => setIsEditRoomModalOpen(true), [])
  const handleCloseEditRoomModal = useCallback(() => setIsEditRoomModalOpen(false), [])

  useEffect(() => {
    console.log('=== 준비 상태 디버깅 ===')
    console.log('hostId:', roomInfo.hostId)
    console.log('myUserId:', myUserId)
    console.log('isHost:', roomInfo.hostId === myUserId)
    console.log('roomInfo.status:', roomInfo.status)
    console.log('userList:', userList)

    const nonHostUsers = (userList || []).filter((u) => u.userId !== roomInfo.hostId)
    console.log('방장 제외 유저:', nonHostUsers)
    console.log('전원 준비 여부(직접 계산):', nonHostUsers.every((u) => u.isReady))
    console.log('allReady(useMemo):', allReady)
  }, [roomInfo, userList, myUserId, allReady])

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
    lobbyService.startGame(roomId) // ✅ 여기서 publish(/app/rooms/start/{roomId}) 나감
  }, [roomId, allReady])

  const handleLeave = useCallback(async () => {
    if (!roomId) return
    try {
      lobbyService.leaveRoom(roomId)
    } catch (e) {
      console.error('leaveRoom 실패:', e)
    } finally {
      navigate('/main', { replace: true })
    }
  }, [roomId, navigate])

  return (
    <>
      <LobbyHeader
        title={roomInfo.title || '로비'}
        currentUsers={roomInfo.currentUsers}
        maxUsers={roomInfo.maxUsers}
        isHost={isHost}
      />

      <VideoChatLayout
        participants={participants}
        maxPlayers={roomInfo.maxUsers}
        selectedUserId={selectedUserId}
        onSelectUser={handleSelectUser}
        chatMessages={lkMessages}
        isChatOpen={isChatOpen}
        onToggleChat={handleToggleChat}
        onSendMessage={sendMessage}
        currentUserId={myUserId || 'unknown'}
        height="calc(100vh - 180px)"
        padding={16}
        childrenBottom={
          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={allReady} // ✅ 전원 준비 완료 계산값 전달(프론트 계산)
            onDeviceSetting={() => window.dispatchEvent(new Event('open-device-setting'))}
            onRoomSetting={handleRoomSetting}
            onReadyToggle={handleReadyToggle}
            onStartGame={handleStartGame}
            onLeave={handleLeave}
          />
        }
      />

      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={handleCloseEditRoomModal}
        onSubmit={handleSubmitEditRoom}
        currentTitle={roomInfo.title}
      />
    </>
  )
}
