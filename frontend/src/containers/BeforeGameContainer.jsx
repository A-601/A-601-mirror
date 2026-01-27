// src/containers/BeforeGameContainer.jsx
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

const toStr = (v) => String(v ?? '').trim()

export default function BeforeGameContainer({ roomId }) {
  const navigate = useNavigate()
  const { participants, myUserId: myIdentity, roomInfo } = useParticipants()

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || 'unknown',
  })

  const joinPassword = useRoomStore((s) => s.joinPassword)

  // ✅ 서버에서 내려오는 userList (userId <-> nickName(PlayerX))
  const userList = useAppStore((s) => s.userList)

  // ✅ store에 저장된 내 userId(세션 기반)가 있으면 이걸 우선 사용
  const myUserIdFromStore = useAppStore((s) => s.myUserId)

  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false)

  // ✅ identity("Player4") -> userId("4") 로 변환
  const resolveUserId = useCallback(
    (value) => {
      const v = toStr(value)
      if (!v) return ''

      // 이미 숫자면 그대로
      if (/^\d+$/.test(v)) return v

      // nickName(=identity) 매핑
      const found = (userList || []).find((u) => toStr(u?.nickName) === v || toStr(u?.userId) === v)
      return toStr(found?.userId)
    },
    [userList]
  )

  // ✅ 내 userId(숫자) 확정: store 우선, 없으면 LK identity -> userList로 변환
  const myUserId = useMemo(() => {
    const a = resolveUserId(myUserIdFromStore)
    if (a) return a
    const b = resolveUserId(myIdentity)
    return b
  }, [myUserIdFromStore, myIdentity, resolveUserId])

  // ✅ host 판별은 "숫자 userId"끼리 비교
  const hostId = useMemo(() => toStr(roomInfo?.hostId), [roomInfo?.hostId])
  const isHost = useMemo(() => Boolean(hostId) && Boolean(myUserId) && hostId === myUserId, [hostId, myUserId])

  // ✅ 내 ready 상태도 userId 기준으로 찾기
  const myInfo = useMemo(() => {
    const me = toStr(myUserId)
    if (!me) return null
    return (userList || []).find((u) => toStr(u?.userId) === me) ?? null
  }, [userList, myUserId])

  const isReady = Boolean(myInfo?.isReady)

  /**
   * ✅✅ FIX: "정원(maxUsers) 충족 + (host 제외) 전원 ready" 일 때만 allReady=true
   *
   * - 기존 문제: nonHostUsers가 1명뿐이어도 그 1명이 ready면 true가 됐음
   * - 개선: 현재 인원(currentUsers 또는 userList.length)이 maxUsers에 도달했는지 먼저 체크
   */
  const allReady = useMemo(() => {
    const hid = toStr(roomInfo?.hostId)
    const list = Array.isArray(userList) ? userList : []

    // maxUsers / currentUsers 정규화
    const max = Number(roomInfo?.maxUsers ?? 0)
    const currentFromRoomInfo = Number(roomInfo?.currentUsers ?? 0)

    // 서버가 currentUsers를 신뢰할 수 있으면 그걸 우선, 아니면 userList 길이 사용
    const current = Number.isFinite(currentFromRoomInfo) && currentFromRoomInfo > 0 ? currentFromRoomInfo : list.length

    // ✅ 정원 미달이면 시작 불가
    if (!Number.isFinite(max) || max <= 0) return false
    if (current < max) return false

    // host 제외 유저들
    const nonHostUsers = list.filter((u) => toStr(u?.userId) !== hid)

    // ✅ 비정상 방지: 정원 도달했는데 nonHost가 0명이면 시작 불가
    if (nonHostUsers.length === 0) return false

    // ✅ host 제외 전원 준비 완료여야 시작 가능
    return nonHostUsers.every((u) => Boolean(u?.isReady))
  }, [roomInfo?.hostId, roomInfo?.maxUsers, roomInfo?.currentUsers, userList])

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

      const jp = toStr(joinPassword)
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
        currentUserId={myIdentity || 'unknown'}
        height="calc(100vh - 180px)"
        padding={16}
        childrenBottom={
          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={allReady}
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
