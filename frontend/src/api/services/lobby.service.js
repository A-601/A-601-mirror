//로비 비즈니스 로직
import { socketService } from './socket.service';
import { useAppStore } from '../../store/useAppStore';

class LobbyService {
  constructor() {
    this.lastReadyTime = 0;  
  }
  // 로비 입장 (구독 설정)
  enterLobby(roomId, userId=null) {
    console.log('로비 입장test:', roomId, userId);
    // 방 전체 메시지 구독
    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      this.handleRoomMessage(message);
    });

    // 개인 메시지 구독
    if (userId){
    socketService.subscribe(`/topic/room/${roomId}/${userId}`, (message) => {
      this.handleUserMessage(message);
    });}
  }

  handleRoomMessage(message) {
    console.log('방 메시지tst:', message);
    const store = useAppStore.getState();

    switch (message.type) {
      case 'GAME_STATUS':
        store.updateRoomStatus(message.data);
        break;
      case 'ROOMS_CHAT':
        store.addChatMessage(message.data);
        break;
    }
  }

  handleUserMessage(message) {
    const store = useAppStore.getState();
    if (message.type === 'GAME_START') {
      store.setGameStarted(message.data);
    }
  }

  toggleReady(roomId) {
    const now = Date.now();
    
    // 1초 쿨타임 체크
    if (now - this.lastReadyTime < 1000) {
      console.log('준비 연타 방지 1초 쿨타임tst');
      return false;
    }
    
    this.lastReadyTime = now;
    console.log('준비 상태 변경:', roomId);
    
    socketService.publish(`/app/room/ready/${roomId}`, { roomId });
    return true;
  }

  startGame(roomId) {
   console.log('🎮 게임 시작:', roomId);
    socketService.publish(`/app/rooms/start/${roomId}`, {});
  }

  leaveRoom(roomId) {
   console.log('🚶 방 나가기:', roomId);
    
    // 1. 서버에 나가기 알림
    socketService.publish(`/app/room/leave/${roomId}`, { roomId });
    
    // 2. 소켓 연결 끊기
    socketService.disconnect();
  }
}

export const lobbyService = new LobbyService();

