// src/api/services/lobby.service.js
import { useAppStore } from '../../store'
import { gameService } from './game.service'
import { socketService } from './socket.service'

const getSessionUserId = () => {
  return (
    sessionStorage.getItem('userId') ||
    sessionStorage.getItem('user_id') ||
    sessionStorage.getItem('id') ||
    ''
  )
}

class LobbyService {
  constructor() {
    this.lastReadyTime = 0

    // ✅ 현재 roomId 보관 (ROOM_ENTER에서 개인구독 붙이기 위해)
    this.currentRoomId = null

    // ✅ 개인 구독 중복 방지
    this.personalSubKey = ''
  }

  ensurePersonalSubscribe(roomId, userId) {
    const rid = String(roomId ?? '').trim()
    const uid = String(userId ?? '').trim()
    if (!rid || !uid) return

    const key = `${rid}|${uid}`
    if (this.personalSubKey === key) return
    this.personalSubKey = key

    socketService.subscribe(`/topic/room/${rid}/${uid}`, (message) => {
      this.handlePersonalMessage(message)
    })
    // console.log('✅ 개인 구독 성공:', { roomId: rid, userId: uid })
  }

  enterLobby(roomId) {
    const rid = String(roomId ?? '').trim()
    if (!rid) {
      console.warn('⚠️ enterLobby: roomId가 없습니다.')
      return
    }

    this.currentRoomId = rid

    const userId = getSessionUserId()
    // console.log('🚪 로비 입장:', { roomId: rid, userId })


    // ✅ gameService에 roomId 저장
    gameService.currentRoomId = roomId

    useAppStore.getState().setStage('lobby')

    const store = useAppStore.getState()


    // ✅✅ 게임 중이면 lobby로 stage 덮어쓰기 금지
    // - 재연결/enterLobby 재호출로 host만 lobby로 떨어지는 현상 방지
    if (!store.isGameStarted && store.currentStage !== 'ending') {
      store.setStage('lobby')
    }

    socketService.subscribe(`/topic/room/${rid}`, (message) => {
      this.handleRoomMessage(message)
    })

    // ✅ userId가 이미 있으면 개인 구독
    if (userId) {
      this.ensurePersonalSubscribe(rid, userId)
    } else {
      console.warn('⚠️ userId가 없어 개인 메시지 구독을 건너뜁니다. (ROOM_ENTER에서 보강 예정)')
    }
  }

  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()
    // console.log('전체:', message)

    // ✅ 게임 관련 브로드캐스트는 gameService로 위임 (GAME_OVER 포함)
    if (type === 'GAME_PHASE' || type === 'PLAYER_DEATH' || type === 'GAME_OVER' || type === 'JUDGMENT') {
      gameService.handleRoomMessage(message)
      return
    }

    switch (type) {
      case 'ROOM_ENTER': {
        // 서버가 room topic으로 userId를 줄 때, session에 없으면 세팅
        const incomingUserId = String(message?.userId ?? '').trim()
        if (incomingUserId) {
          const currentUserId = getSessionUserId()
          if (!currentUserId) {
            store.setMyUserId(incomingUserId)

            // ✅✅ userId가 늦게 잡히는 케이스 보강:
            // myUserId 세팅 직후 개인구독을 바로 붙여서 GAME_START 등 개인 메시지 유실 방지
            const rid = String(this.currentRoomId ?? '').trim()
            if (rid) {
              this.ensurePersonalSubscribe(rid, incomingUserId)
            } else {
              console.warn('⚠️ currentRoomId가 없어 개인구독 보강을 못했습니다.')
            }
          }
        }
        break
      }

      case 'GAME_STATUS':
        store.updateRoomStatus(data)
        break

      case 'ROOMS_CHAT':
        store.addChatMessage(data)
        break

      default:
        break
    }
  }

  handlePersonalMessage(message) {
    const { type } = message || {}
    // console.log('개인:', message)

    // ✅ 게임 개인 메시지는 gameService에서 처리 (VIDEO_VIEW 추가)
    if (type === 'GAME_START' || type === 'ALIEN_PICK' || type === 'VIDEO_VIEW') {
      gameService.handlePersonalMessage(message)
      return
    }

    switch (type) {
      case 'HOST_CHANGED': {
        const store = useAppStore.getState()
        store.setRoomInfo({ hostId: message?.data?.newHostId })
        break
      }

      case 'KICKED':
        alert('방에서 강퇴되었습니다.')
        window.dispatchEvent(new Event('leave-room'))
        break

      default:
        // console.log('📬 (Lobby) ignore personal:', message)
        break
    }
  }

  toggleReady(roomId) {
    const now = Date.now()
    if (now - this.lastReadyTime < 1000) return false
    this.lastReadyTime = now
    socketService.publish(`/app/room/ready/${roomId}`, { roomId })
    return true
  }

  startGame(roomId) {
    socketService.publish(`/app/rooms/start/${roomId}`, {})
  }

  leaveRoom(roomId) {
    socketService.publish(`/app/room/leave/${roomId}`, { roomId })
    socketService.disconnect()

    // ✅ leave 후 키 정리(다음 방 들어갈 때 개인구독 재설정 가능)
    this.currentRoomId = null
    this.personalSubKey = ''
  }
}

export const lobbyService = new LobbyService()
