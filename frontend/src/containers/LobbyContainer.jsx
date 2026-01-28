// src/containers/LobbyContainer.jsx
import { LiveKitRoom, useRoomContext, RoomAudioRenderer } from '@livekit/components-react'
import '@livekit/components-styles'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import Ending from '../components/InGame/ending'
import PirateResult from '../components/InGame/pirateResult'
import Roll from '../components/InGame/roll'
import Ai from './AiContainer'
import BeforeGameContainer from './BeforeGameContainer'
import MorningContainer from './MorningContainer'
import NightContainer from './NightContainer'
import NightResultContainer from './NightResultContainer'

import { lobbyService } from '../api/services/lobby.service'
import { socketService } from '../api/services/socket.service'
import { lobbyManager } from '../hooks/lobby/lobbyManager'
import { useAppStore, useRoomStore } from '../store'

import { DeviceSettingModal } from '../components/modal/deviceSettingModal'

const getSessionUserId = () => {
  return sessionStorage.getItem('userId') || sessionStorage.getItem('user_id') || sessionStorage.getItem('id') || ''
}

function DeviceSettingGate({ isOpen, onClose }) {
  const room = useRoomContext()

  const handleComplete = useCallback(
    async ({ videoEnabled, audioEnabled }) => {
      try {
        if (!room?.localParticipant) {
          console.warn('⚠️ localParticipant가 없습니다.')
          onClose?.()
          return
        }
        await room.localParticipant.setCameraEnabled(Boolean(videoEnabled))
        await room.localParticipant.setMicrophoneEnabled(Boolean(audioEnabled))
        onClose?.()
      } catch (e) {
        console.error('❌ 기기 설정 실패:', e)
        alert('기기 설정에 실패했습니다.')
      }
    },
    [room, onClose]
  )

  return <DeviceSettingModal isOpen={isOpen} onClose={onClose} onComplete={handleComplete} />
}

// ✅✅ 내가 죽으면 A/V 송신 차단
function DeadPublishGuard() {
  const room = useRoomContext()

  const myUserId = useAppStore((s) => s.myUserId)
  const deadUserIds = useAppStore((s) => s.deadUserIds)

  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? '').trim()
    if (!me) return false
    return (deadUserIds || []).includes(me)
  }, [myUserId, deadUserIds])

  useEffect(() => {
    if (!room?.localParticipant) return
    if (!isMeDead) return

    // ✅ 송신 OFF
    room.localParticipant.setCameraEnabled(false).catch(() => {})
    room.localParticipant.setMicrophoneEnabled(false).catch(() => {})
    room.localParticipant.setScreenShareEnabled?.(false)?.catch?.(() => {})

    // console.log('[DeadPublishGuard] me is dead -> stop publishing A/V')
  }, [room, isMeDead])

  return null
}

export default function LobbyContainer() {
  const navigate = useNavigate()
  const { roomId: roomIdFromUrl } = useParams()

  // roomSlice
  const roomIdFromStore = useRoomStore((s) => s.roomId)
  const liveKitUrl = useRoomStore((s) => s.liveKitUrl)
  const token = useRoomStore((s) => s.token)
  const joinPassword = useRoomStore((s) => s.joinPassword)
  const clearJoinInfo = useRoomStore((s) => s.clearJoinInfo)

  const roomId = roomIdFromUrl || roomIdFromStore

  // lobbySlice
  const setRoomInfo = useAppStore((s) => s.setRoomInfo)
  const resetLobby = useAppStore((s) => s.resetLobby)
  const setMyUserId = useAppStore((s) => s.setMyUserId)
  const restoreFromSession = useAppStore((s) => s.restoreFromSession)

  const currentStage = useAppStore((s) => s.currentStage)
  

  const myRole = useAppStore((s) => s.myRole)
  const effectiveRole = myRole ?? 'HUMAN'

  // Device modal state
  const [isDeviceSettingModalOpen, setIsDeviceSettingModalOpen] = useState(false)
  const openDeviceSetting = useCallback(() => setIsDeviceSettingModalOpen(true), [])
  const closeDeviceSetting = useCallback(() => setIsDeviceSettingModalOpen(false), [])

  useEffect(() => {
    const handler = () => openDeviceSetting()
    window.addEventListener('open-device-setting', handler)
    return () => window.removeEventListener('open-device-setting', handler)
  }, [openDeviceSetting])

  // 방 메타
  const [roomMeta, setRoomMeta] = useState({ loaded: false, isPrivate: false })
  const connectAttemptKeyRef = useRef('')
  const didFetchInfoRef = useRef('')

  // LiveKit serverUrl 변환
  const serverUrl = useMemo(() => {
    if (!liveKitUrl) return null
    return liveKitUrl.replace(/^ws:\/\//, 'http://').replace(/^wss:\/\//, 'https://')
  }, [liveKitUrl])

  

  // 1) 새로고침 대비: 세션 복원(역할/스테이지 “표시 유지”용)
  useEffect(() => {
    restoreFromSession()
  }, [restoreFromSession])

  // 2) userId 설정
  useEffect(() => {
    const userId = getSessionUserId()
    if (userId) setMyUserId(userId)
  }, [setMyUserId])

  // 3) 방 메타 확인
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

  // 4) 방 정보 조회(HTTP)
  useEffect(() => {
    if (!roomId) return
    if (!roomMeta.loaded) return

    const jp = String(joinPassword ?? '').trim()
    if (roomMeta.isPrivate && !jp) return

    const fetchKey = `${roomId}|${roomMeta.isPrivate}|${jp}`
    if (didFetchInfoRef.current === fetchKey) return
    didFetchInfoRef.current = fetchKey

    const fetchRoom = async () => {
      try {
        const info = await lobbyManager.fetchRoomInfo(roomId, jp)
        setRoomInfo(info)
      } catch (err) {
        console.error('방 정보 조회 실패:', err)
        navigate('/main')
      }
    }

    fetchRoom()
  }, [roomId, roomMeta, joinPassword, navigate, setRoomInfo])

  // 5) STOMP 연결 + enterLobby(구독 세팅)
  useEffect(() => {
    if (!roomId) {
      navigate('/main')
      return
    }

    const accessToken = sessionStorage.getItem('access_token')
    if (!accessToken) {
      navigate('/main')
      return
    }

    if (!roomMeta.loaded) return

    const jp = String(joinPassword ?? '').trim()
    if (roomMeta.isPrivate && !jp) return

    if (socketService.isConnected) {
      lobbyService.enterLobby(roomId)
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
        // console.log('✅ (LobbyContainer) WebSocket 연결 성공')
        lobbyService.enterLobby(roomId)
      },
      onError: (e) => {
        console.error('❌ (LobbyContainer) WebSocket 연결 실패:', e)
      },
    })
  }, [roomId, joinPassword, navigate, roomMeta])

  // 6) LiveKit 정보 없으면 메인으로
  useEffect(() => {
    if (!serverUrl || !token) navigate('/main')
  }, [serverUrl, token, navigate])

  // 7) leave hook
  useEffect(() => {
    const onLeave = () => {
      resetLobby()
      clearJoinInfo()
      navigate('/main')
    }
    window.addEventListener('leave-room', onLeave)
    return () => window.removeEventListener('leave-room', onLeave)
  }, [resetLobby, clearJoinInfo, navigate])

  if (!serverUrl || !token) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h2 style={{ color: '#FF0000', fontSize: 24 }}>로딩 중...</h2>
      </div>
    )
  }

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'transparent', padding: 16 }}>
      <LiveKitRoom
        video
        audio
        token={token}
        serverUrl={serverUrl}
        connect
        data-lk-theme="default"
        style={{ height: '100%', background: 'transparent' }}
      >
        {/* ✅✅✅ 원격 음성 출력은 이 컴포넌트가 책임짐 (가장 안정적) */}
        <RoomAudioRenderer />

        {/* ✅✅ 내가 죽으면 내 송신을 강제 OFF */}
        <DeadPublishGuard />

        {/* stage는 오직 store(currentStage) 기반 */}
        {currentStage === 'role' ? (
          <Roll roleType={effectiveRole} />
        ) : currentStage === 'pirate' ? (
          <PirateResult />
        ) : currentStage === 'morning' ? (
          <MorningContainer />
        ) : currentStage === 'ai' ? (
          <Ai />
        ) : currentStage === 'night' ? (
          <NightContainer />
        ) : currentStage === 'result' ? (
          <NightResultContainer />
        ) : currentStage === 'judgment' ? (  
          <ResultAi />
        ) : currentStage === 'ending' ? (
          <Ending />
        ) : (
          <BeforeGameContainer roomId={roomId} />
        )}

        <DeviceSettingGate isOpen={isDeviceSettingModalOpen} onClose={closeDeviceSetting} />
      </LiveKitRoom>
    </div>
  )
}
