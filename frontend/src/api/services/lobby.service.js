// src/api/services/lobby.service.js
import { socketService } from './socket.service'
import { useAppStore } from '../../store'
import { gameService } from './game.service'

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
  }

  enterLobby(roomId) {
    if (!roomId) {
      console.warn('⚠️ enterLobby: roomId가 없습니다.')
      return
    }

    const userId = getSessionUserId()
    console.log('🚪 로비 입장:', { roomId, userId })

    // 로비 진입 시 stage를 lobby로
    useAppStore.getState().setStage('lobby')

    // 1) 방 전체 메시지
    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      this.handleRoomMessage(message)
    })

    // 2) 개인 메시지
    if (userId) {
      socketService.subscribe(`/topic/room/${roomId}/${userId}`, (message) => {
        this.handlePersonalMessage(message)
      })
    } else {
      console.warn('⚠️ userId가 없어 개인 메시지 구독을 건너뜁니다.')
    }
  }

  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()
    console.log("전체:", message)
    // ✅ 게임 시작 이후의 “게임 관련”은 전부 gameService로 위임
    if (type === 'GAME_PHASE') {
      gameService.handleRoomMessage(message)
      return
    }

    switch (type) {
      case 'ROOM_ENTER':
        if (message?.userId) {
          const currentUserId = getSessionUserId()
          if (!currentUserId) {
            store.setMyUserId(message.userId)
          }
        }
        break

      case 'GAME_STATUS':
        store.updateRoomStatus(data)
        break

      case 'ROOMS_CHAT':
        store.addChatMessage(data)
        break

      default:
        // 로비에서 필요 없는 타입이면 무시(또는 로그만)
        // console.log('📩 (Lobby) ignore:', message)
        break
    }
  }

  handlePersonalMessage(message) {
    const { type } = message || {}
    console.log("개인:", message)
    // ✅ 게임 시작 이후 개인 게임 메시지도 gameService가 처리
    if (type === 'GAME_START') {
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
  }
}

export const lobbyService = new LobbyService()
