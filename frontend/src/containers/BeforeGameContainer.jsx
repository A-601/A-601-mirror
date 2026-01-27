// BeforeGameContainer.jsx
import { useCallback, useMemo, useState } from 'react'   // ✅ useMemo 추가
import { useNavigate } from 'react-router-dom'

import LobbyHeader from '../components/Lobby/LobbyHeader'
import ControlBar from '../components/Lobby/ControlBar'
import EditRoomModal from '../components/modal/editRoomModal'

import VideoChatLayout from '../components/common/VideoChatLayout'
import { useParticipants } from '../hooks/lobby/useParticipants'
import { useLiveKitChat } from '../hooks/lobby/useLiveKitChat'

import { lobbyService } from '../api/services/lobby.service'
import { lobbyManager } from '../hooks/lobby/lobbyManager'
import { useAppStore, useRoomStore } from '../store'

export default function BeforeGameContainer({ roomId }) {
  const navigate = useNavigate()
  const { participants, myUserId, roomInfo } = useParticipants()
  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({ currentUserId: myUserId || 'unknown' })

  const joinPassword = useRoomStore((s) => s.joinPassword)

  const userList = useAppStore((s) => s.userList)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(true)

  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false)

  const isHost = String(roomInfo.hostId) === String(myUserId) // ✅ 타입 섞임 대비
  const myInfo = userList.find((u) => String(u.userId) === String(myUserId))
  const isReady = Boolean(myInfo?.isReady)

  // ✅ 여기부터가 핵심: 전원 준비 완료 계산
  const maxUsers = Number(roomInfo.maxUsers ?? 0)
  const currentUsers = Number(roomInfo.currentUsers ?? userList.length ?? 0)

  const readyCount = useMemo(() => {
    return (userList ?? []).filter((u) => u?.isReady === true).length
  }, [userList])

  const allReady = useMemo(() => {
    // "모두 준비" = (현재 인원 꽉 참) && (readyCount == maxUsers) && (maxUsers 유효)
    if (!Number.isFinite(maxUsers) || maxUsers <= 0) return false
    if (currentUsers !== maxUsers) return false
    return readyCount === maxUsers
  }, [readyCount, currentUsers, maxUsers])

  const handleSelectUser = useCallback((userId) => setSelectedUserId(userId), [])
  const handleToggleChat = useCallback(() => setIsChatOpen((p) => !p), [])

  const handleRoomSetting = useCallback(() => setIsEditRoomModalOpen(true), [])
  const handleCloseEditRoomModal = useCallback(() => setIsEditRoomModalOpen(false), [])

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
            allReady={allReady} // ✅ 전원 준비 완료 계산값 전달
            onDeviceSetting={() => window.dispatchEvent(new Event('open-device-setting'))}
            onRoomSetting={handleRoomSetting}
            onReadyToggle={handleReadyToggle}
            onStartGame={handleStartGame} // ✅ 방장 버튼 클릭 시 startGame 호출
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
