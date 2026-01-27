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
  }

  enterLobby(roomId) {
    if (!roomId) {
      console.warn('⚠️ enterLobby: roomId가 없습니다.')
      return
    }

    const userId = getSessionUserId()
    console.log('🚪 로비 입장:', { roomId, userId })

    // ✅ gameService에 roomId 저장
    gameService.currentRoomId = roomId

    useAppStore.getState().setStage('lobby')

    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      this.handleRoomMessage(message)
    })

    if (userId) {
      socketService.subscribe(`/topic/room/${roomId}/${userId}`, (message) => {
        this.handlePersonalMessage(message)
      })
      console.log('개인 성공')
    } else {
      console.warn('⚠️ userId가 없어 개인 메시지 구독을 건너뜁니다.')
    }
  }

  handleRoomMessage(message) {
    const { type, data } = message || {}
    const store = useAppStore.getState()
    console.log('전체:', message)

    // ✅ 게임 메시지 위임 확장
    if (type === 'GAME_PHASE' || type === 'PLAYER_DEATH') {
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
        break
    }
  }

  handlePersonalMessage(message) {
    const { type } = message || {}
    console.log('개인:', message)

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
        console.log('📬 (Lobby) ignore personal:', message)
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