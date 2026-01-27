import { useAppStore } from '../../store'
import { socketService } from './socket.service'

// 유틸리티: sessionStorage에서 userId 가져오기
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

  /**
   * 로비 입장: 필요한 채널 구독 설정
   */
  enterLobby(roomId) {
    if (!roomId) {
      console.warn('⚠️ enterLobby: roomId가 없습니다.')
      return
    }

    const userId = getSessionUserId()

    console.log('🚪 로비 입장:', { roomId, userId })

    // ⭐ 로비 단계로 설정
    useAppStore.getState().setStage('lobby')

    // 1️⃣ 방 전체 메시지 구독
    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      this.handleRoomMessage(message)
    })

    // 2️⃣ 개인 메시지 구독
    if (userId) {
      socketService.subscribe(`/topic/room/${roomId}/${userId}`, (message) => {
        this.handlePersonalMessage(message)
      })
    } else {
      console.warn('⚠️ userId가 없어 개인 메시지 구독을 건너뜁니다.')
    }
  }

  /**
   * 방 전체 메시지 핸들러
   */
  handleRoomMessage(message) {
    const { type, data } = message
    const store = useAppStore.getState()

    switch (type) {
      case 'ROOM_ENTER':
        // ROOM_ENTER 메시지에서 userId 추출 (백업용)
        if (message.userId) {
          const currentUserId = getSessionUserId()
          if (!currentUserId) {
            console.log('🆔 ROOM_ENTER에서 userId 저장:', message.userId)
            store.setMyUserId(message.userId) // ⭐ setMyUserId가 sessionStorage 동기화
          }
        }
        console.log('📥 방 입장 알림:', message)
        break

      case 'GAME_STATUS':
        console.log('📊 방 상태 업데이트:', data)
        store.updateRoomStatus(data)
        
        // ⭐ 페이즈 정보가 있으면 stage 업데이트
        if (data.phase) {
          this.handlePhaseChange(data.phase)
        }
        break

      case 'ROOMS_CHAT':
        console.log('💬 채팅 메시지:', data)
        store.addChatMessage(data)
        break

      default:
        console.log('📩 알 수 없는 방 메시지:', message)
        break
    }
  }

  /**
   * 개인 메시지 핸들러
   */
  handlePersonalMessage(message) {
    const { type, data } = message
    const store = useAppStore.getState()

    switch (type) {
      case 'GAME_START':
        console.log('🎮 게임 시작! 내 역할:', data)
        store.setGameStarted(data) // ⭐ 내부에서 sessionStorage 동기화
        break

      case 'HOST_CHANGED':
        console.log('👑 방장 변경:', data)
        store.setRoomInfo({ hostId: data.newHostId })
        break

      case 'KICKED':
        console.warn('🚫 강퇴당함')
        alert('방에서 강퇴되었습니다.')
        window.dispatchEvent(new Event('leave-room'))
        break

      default:
        console.log('📬 알 수 없는 개인 메시지:', message)
        break
    }
  }

  /**
   * ⭐ 페이즈 변경 처리
   */
  handlePhaseChange(phase) {
    const store = useAppStore.getState()
    
    // phase → stage 매핑
    const phaseToStage = {
      'DAY': 'morning',      // 낮
      'NIGHT': 'morning',    // 밤 (화면은 같을 수 있음)
      'DEFENSE': 'morning',  // 변론
    }

    const newStage = phaseToStage[phase] || 'morning'
    
    if (store.currentStage !== newStage) {
      console.log('🎬 페이즈 변경:', phase, '→', newStage)
      store.setStage(newStage)
    }
  }

  /**
   * 준비 상태 토글 (1초 쿨타임)
   */
  toggleReady(roomId) {
    const now = Date.now()

    if (now - this.lastReadyTime < 1000) {
      console.log('⏱️ 준비 버튼 쿨타임 (1초)')
      return false
    }

    this.lastReadyTime = now
    console.log('✅ 준비 상태 토글:', roomId)

    socketService.publish(`/app/room/ready/${roomId}`, { roomId })
    return true
  }

  /**
   * 게임 시작 (방장만 가능)
   */
  startGame(roomId) {
    console.log('🎮 게임 시작 요청:', roomId)
    socketService.publish(`/app/rooms/start/${roomId}`, {})
  }

  /**
   * 방 나가기
   */
  leaveRoom(roomId) {
    console.log('🚪 방 나가기:', roomId)

    // 1) 서버에 나가기 알림
    socketService.publish(`/app/room/leave/${roomId}`, { roomId })

    // 2) 소켓 연결 끊기
    socketService.disconnect()
  }
}

export const lobbyService = new LobbyService()