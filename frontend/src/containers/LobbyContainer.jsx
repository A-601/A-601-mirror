// import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
// import { useNavigate, useParams } from 'react-router-dom'
// import { LiveKitRoom, useRoomContext } from '@livekit/components-react'
// import '@livekit/components-styles'

// import Roll from '../components/InGame/roll'
// import MorningContainer from './MorningContainer'
// import BeforeGameContainer from './BeforeGameContainer'
// import PirateResult from '../components/InGame/pirateResult'
// import Ai from './AIContainer'

// import { DeviceSettingModal } from '../components/modal/DeviceSettingModal'

// import { socketService } from '../api/services/socket.service'
// import { lobbyService } from '../api/services/lobby.service'
// import { lobbyManager } from '../hooks/lobby/lobbyManager'
// import { useRoomStore, useAppStore } from '../store'

// // ============================================================
// // Helpers
// // ============================================================
// const getSessionUserId = () => {
//   return sessionStorage.getItem('userId') || sessionStorage.getItem('user_id') || sessionStorage.getItem('id') || ''
// }

// // LiveKitRoom 내부에서 room 접근 가능한 DeviceSetting gate
// function DeviceSettingGate({ isOpen, onClose }) {
//   const room = useRoomContext()

//   const handleComplete = useCallback(
//     async ({ videoEnabled, audioEnabled }) => {
//       try {
//         if (!room?.localParticipant) {
//           console.warn('⚠ localParticipant가 없습니다.')
//           onClose?.()
//           return
//         }
//         await room.localParticipant.setCameraEnabled(Boolean(videoEnabled))
//         await room.localParticipant.setMicrophoneEnabled(Boolean(audioEnabled))
//         onClose?.()
//       } catch (e) {
//         console.error('❌ 기기 설정 실패:', e)
//         alert('기기 설정에 실패했습니다.')
//       }
//     },
//     [room, onClose]
//   )

//   return <DeviceSettingModal isOpen={isOpen} onClose={onClose} onComplete={handleComplete} />
// }

// // ============================================================
// // Main LobbyContainer (Connection Shell)
// // screen: 'lobby' | 'role' | 'morning'
// // roleOverride: 'ALIEN' | 'HUMAN' | 'SYSTEM_ENGINEER' | 'VIDEO_ENGINEER' | 'PIRATE' | null
// // ============================================================
// export default function LobbyContainer({ screen = 'lobby', roleOverride = null }) {
//   const navigate = useNavigate()
//   const { roomId: roomIdFromUrl } = useParams()

//   // roomSlice
//   const roomIdFromStore = useRoomStore((s) => s.roomId)
//   const liveKitUrl = useRoomStore((s) => s.liveKitUrl)
//   const token = useRoomStore((s) => s.token)
//   const joinPassword = useRoomStore((s) => s.joinPassword)
//   const clearJoinInfo = useRoomStore((s) => s.clearJoinInfo)

//   const roomId = roomIdFromUrl || roomIdFromStore

//   // lobbySlice
//   const setRoomInfo = useAppStore((s) => s.setRoomInfo)
//   const resetLobby = useAppStore((s) => s.resetLobby)
//   const setMyUserId = useAppStore((s) => s.setMyUserId)
//   const isGameStarted = useAppStore((s) => s.isGameStarted)
//   const myRole = useAppStore((s) => s.myRole)

//   // role 최종값
//   const effectiveRole = roleOverride ?? myRole ?? 'HUMAN'

//   // Device modal state (shell 레벨)
//   const [isDeviceSettingModalOpen, setIsDeviceSettingModalOpen] = useState(false)
//   const openDeviceSetting = useCallback(() => setIsDeviceSettingModalOpen(true), [])
//   const closeDeviceSetting = useCallback(() => setIsDeviceSettingModalOpen(false), [])

//   // 외부(로비 UI)에서 window 이벤트로 열 수 있게
//   useEffect(() => {
//     const handler = () => openDeviceSetting()
//     window.addEventListener('open-device-setting', handler)
//     return () => window.removeEventListener('open-device-setting', handler)
//   }, [openDeviceSetting])

//   // 방 메타
//   const [roomMeta, setRoomMeta] = useState({ loaded: false, isPrivate: false })
//   const connectAttemptKeyRef = useRef('')
//   const didFetchInfoRef = useRef('')

//   // LiveKit serverUrl 변환
//   const serverUrl = useMemo(() => {
//     if (!liveKitUrl) return null
//     return liveKitUrl.replace(/^ws:\/\//, 'http://').replace(/^wss:\/\//, 'https://')
//   }, [liveKitUrl])

//   // 1) userId 세팅
//   useEffect(() => {
//     const userId = getSessionUserId()
//     if (userId) setMyUserId(userId)
//   }, [setMyUserId])

//   // 2) 방 메타 확인
//   useEffect(() => {
//     if (!roomId) return

//     const run = async () => {
//       try {
//         const canJoin = await lobbyManager.checkCanJoin(roomId)
//         const isPrivate = Boolean(canJoin?.isPrivate)
//         setRoomMeta({ loaded: true, isPrivate })
//       } catch (err) {
//         console.error('방 참가 가능 여부 조회 실패:', err)
//         navigate('/main')
//       }
//     }

//     run()
//   }, [roomId, navigate])

//   // 3) 방 정보 조회 (HTTP)
//   useEffect(() => {
//     if (!roomId) return
//     if (!roomMeta.loaded) return

//     const jp = String(joinPassword ?? '').trim()
//     if (roomMeta.isPrivate && !jp) return

//     const fetchKey = `${roomId}|${roomMeta.isPrivate}|${jp}`
//     if (didFetchInfoRef.current === fetchKey) return
//     didFetchInfoRef.current = fetchKey

//     const fetchRoom = async () => {
//       try {
//         const info = await lobbyManager.fetchRoomInfo(roomId, jp)
//         setRoomInfo(info)
//       } catch (err) {
//         console.error('방 정보 조회 실패:', err)
//         navigate('/main')
//       }
//     }

//     fetchRoom()
//   }, [roomId, roomMeta, joinPassword, navigate, setRoomInfo])

//   // 4) STOMP 재연결 + 재구독
//   useEffect(() => {
//     if (!roomId) {
//       navigate('/main')
//       return
//     }

//     const accessToken = sessionStorage.getItem('access_token')
//     if (!accessToken) {
//       navigate('/main')
//       return
//     }

//     if (!roomMeta.loaded) return

//     const jp = String(joinPassword ?? '').trim()
//     if (roomMeta.isPrivate && !jp) return

//     if (socketService.isConnected) {
//       lobbyService.enterLobby(roomId)
//       return
//     }

//     const attemptKey = `${roomId}|${Boolean(accessToken)}|${roomMeta.isPrivate}|${jp}`
//     if (connectAttemptKeyRef.current === attemptKey) return
//     connectAttemptKeyRef.current = attemptKey

//     socketService.connect({
//       accessToken,
//       roomId,
//       password: jp,
//       onConnected: () => {
//         console.log('✅ (LobbyContainer) WebSocket 재연결 성공')
//         lobbyService.enterLobby(roomId)
//       },
//       onError: (e) => {
//         console.error('❌ (LobbyContainer) WebSocket 재연결 실패:', e)
//       },
//     })
//   }, [roomId, joinPassword, navigate, roomMeta])

//   // 5) LiveKit 정보 없으면 메인으로
//   useEffect(() => {
//     if (!serverUrl || !token) {
//       navigate('/main')
//     }
//   }, [serverUrl, token, navigate])

//   // 6) leave hook (연결 shell이 정리 책임)
//   useEffect(() => {
//     const onLeave = () => {
//       resetLobby()
//       clearJoinInfo()
//       navigate('/main')
//     }

//     // leaveRoom을 누르면 lobbyService에서 메시지가 오거나, UI에서 직접 처리할 수도 있음
//     window.addEventListener('leave-room', onLeave)
//     return () => window.removeEventListener('leave-room', onLeave)
//   }, [resetLobby, clearJoinInfo, navigate])

//   // 시작 로그만
//   useEffect(() => {
//     if (isGameStarted) console.log('🎮 게임 시작! 역할:', myRole)
//   }, [isGameStarted, myRole])

//   if (!serverUrl || !token) {
//     return (
//       <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
//         <h2 style={{ color: '#FF0000', fontSize: 24 }}>로딩 중...</h2>
//       </div>
//     )
//   }

//   return (
//     <div style={{ width: '100%', minHeight: '100vh', background: 'transparent', padding: 16 }}>
//       <LiveKitRoom video audio token={token} serverUrl={serverUrl} connect data-lk-theme="default" style={{ height: '100%' }}>
//         {/* stage에 따라 "내부 컴포넌트만" 전환 */}
//         {screen === 'role' ? (
//           <Roll roleType={effectiveRole} />
//         ) : screen === 'pirate' ? (
//           <PirateResult />
//         ) : screen === 'morning' ? (
//           <MorningContainer />
//         ) : screen === 'ai' ? (
//           <Ai />
//         ) : (
//           <BeforeGameContainer roomId={roomId} />
//         )}

//         <DeviceSettingGate isOpen={isDeviceSettingModalOpen} onClose={closeDeviceSetting} />
//       </LiveKitRoom>
//     </div>
//   )
// }

// src/containers/LobbyContainer.jsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { LiveKitRoom, useRoomContext } from '@livekit/components-react'
import '@livekit/components-styles'

import Roll from '../components/InGame/roll'
import MorningContainer from './MorningContainer'
import BeforeGameContainer from './BeforeGameContainer'
import PirateResult from '../components/InGame/pirateResult'
import Ai from './AIContainer'
import NightContainer from './NightContainer'
import NightResultContainer from './NightResultContainer'
import Ending from '../components/InGame/ending'

import { DeviceSettingModal } from '../components/modal/DeviceSettingModal'

import { socketService } from '../api/services/socket.service'
import { lobbyService } from '../api/services/lobby.service'
import { lobbyManager } from '../hooks/lobby/lobbyManager'
import { useRoomStore, useAppStore } from '../store'

// ============================================================
// Helpers
// ============================================================
const getSessionUserId = () => {
  return sessionStorage.getItem('userId') || sessionStorage.getItem('user_id') || sessionStorage.getItem('id') || ''
}

// LiveKitRoom 내부에서 room 접근 가능한 DeviceSetting gate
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

// ============================================================
// Main LobbyContainer
// ============================================================
export default function LobbyContainer({ screen = 'lobby', roleOverride = null }) {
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
  const restoreFromSession = useAppStore((s) => s.restoreFromSession) // ⭐ 추가
  const isGameStarted = useAppStore((s) => s.isGameStarted)
  const myRole = useAppStore((s) => s.myRole)
  const currentStage = useAppStore((s) => s.currentStage) // ⭐ 추가

  // role 최종값
  const effectiveRole = roleOverride ?? myRole ?? 'HUMAN'

  // ⭐ screen도 Zustand 기반으로 (sessionStorage와 동기화)
  const effectiveScreen = screen !== 'lobby' ? screen : currentStage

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

  // ⭐ 1) sessionStorage 복원 (새로고침 대응)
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

  // 4) 방 정보 조회 (HTTP)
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

  // 5) STOMP 재연결 + 재구독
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
        console.log('✅ (LobbyContainer) WebSocket 재연결 성공')
        lobbyService.enterLobby(roomId)
      },
      onError: (e) => {
        console.error('❌ (LobbyContainer) WebSocket 재연결 실패:', e)
      },
    })
  }, [roomId, joinPassword, navigate, roomMeta])

  // 6) LiveKit 정보 없으면 메인으로
  useEffect(() => {
    if (!serverUrl || !token) {
      navigate('/main')
    }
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

  // 시작 로그만
  useEffect(() => {
    if (isGameStarted) console.log('🎮 게임 시작! 역할:', myRole)
  }, [isGameStarted, myRole])

  if (!serverUrl || !token) {
    return (
      <div style={{ width: '100%', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h2 style={{ color: '#FF0000', fontSize: 24 }}>로딩 중...</h2>
      </div>
    )
  }

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'transparent', padding: 16 }}>
      <LiveKitRoom video audio token={token} serverUrl={serverUrl} connect data-lk-theme="default" style={{ height: '100%' }}>
        {/* stage에 따라 "내부 컴포넌트만" 전환 */}
        {screen === 'role' ? (
          <Roll roleType={effectiveRole} />
        ) : effectiveScreen === 'pirate' ? (
          <PirateResult />
        ) : effectiveScreen === 'morning' ? (
          <MorningContainer />
        ) : effectiveScreen === 'ai' ? (
          <Ai />
        ) : screen === 'night' ? (
          <NightContainer />
        ) : screen === 'result' ? (
          <NightResultContainer />
        ) : screen === 'ending' ? (
          <Ending />
        )
        : (
          <BeforeGameContainer roomId={roomId} />
        )}

        <DeviceSettingGate isOpen={isDeviceSettingModalOpen} onClose={closeDeviceSetting} />
      </LiveKitRoom>
    </div>
  )
}
