// 로비 비즈니스 로직
import { socketService } from './socket.service'
import { useAppStore } from '../../store'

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

    // 중복 구독 방지용
    this.joinedRoomId = null
    this.joinedUserId = null
  }

  // 로비 입장 (구독 설정)
  enterLobby(roomId, userId = null) {
    if (!roomId) return

    const store = useAppStore.getState()
    const effectiveUserId = userId || store.myUserId || getSessionUserId() || null

    // 같은 roomId+userId로 이미 enter 했으면 중복 subscribe 방지
    if (this.joinedRoomId === roomId && this.joinedUserId === effectiveUserId) {
      return
    }
    this.joinedRoomId = roomId
    this.joinedUserId = effectiveUserId

    console.log('로비 입장:', roomId, effectiveUserId)

    // 방 전체 메시지 구독
    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      console.log('메시지:', message)
      this.handleRoomMessage(message)
    })

    // 개인 메시지 구독
    if (effectiveUserId) {
      console.log('개인메시지 구독:', roomId, effectiveUserId)
      socketService.subscribe(`/topic/room/${roomId}/${effectiveUserId}`, (message) => {
        this.handleUserMessage(message)
      })
    } else {
      console.warn('⚠️ userId가 없어 개인 topic 구독을 건너뜁니다.')
    }
  }

  handleRoomMessage(message) {
    const store = useAppStore.getState()

    switch (message.type) {
      case 'GAME_STATUS':
        store.updateRoomStatus(message.data)
        break
      case 'ROOMS_CHAT':
        store.addChatMessage(message.data)
        break
      default:
        break
    }
  }

  handleUserMessage(message) {
    const store = useAppStore.getState()
    if (message.type === 'GAME_START') {
      store.setGameStarted(message.data)
    }
  }

  toggleReady(roomId) {
    const now = Date.now()

    // 1초 쿨타임 체크
    if (now - this.lastReadyTime < 1000) {
      console.log('준비 연타 방지 1초 쿨타임')
      return false
    }

    this.lastReadyTime = now
    console.log('준비 상태 변경:', roomId)

    socketService.publish(`/app/room/ready/${roomId}`, { roomId })
    return true
  }

  startGame(roomId) {
    console.log('🎮 게임 시작:', roomId)
    socketService.publish(`/app/rooms/start/${roomId}`, {})
  }

  leaveRoom(roomId) {
    console.log('🚶 방 나가기:', roomId)

    // 1) 서버에 나가기 알림
    socketService.publish(`/app/room/leave/${roomId}`, { roomId })

    // 2) 소켓 연결 끊기
    socketService.disconnect()

    // 다음 입장 때 subscribe 다시 되도록 초기화
    this.joinedRoomId = null
    this.joinedUserId = null
  }
}

export const lobbyService = new LobbyService()
