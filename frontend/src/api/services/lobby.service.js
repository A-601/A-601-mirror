//로비 비즈니스 로직
import { socketService } from './socketService';
import { useLobbyStore } from '@/store';

class LobbyService {
  
  // 로비 입장 (구독 설정)
  enterLobby(roomId, userId) {
    // 방 전체 메시지 구독
    socketService.subscribe(`/topic/room/${roomId}`, (message) => {
      this.handleRoomMessage(message);
    });

    // 개인 메시지 구독
    socketService.subscribe(`/topic/room/${roomId}/${userId}`, (message) => {
      this.handleUserMessage(message);
    });
  }

  handleRoomMessage(message) {
    const store = useLobbyStore.getState();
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
    const store = useLobbyStore.getState();
    if (message.type === 'GAME_START') {
      store.setGameStarted(message.data);
    }
  }

  toggleReady(roomId) {
    socketService.publish(`/app/room/ready/${roomId}`, { roomId });
  }

  startGame(roomId) {
    socketService.publish(`/app/rooms/start/${roomId}`);
  }

  leaveRoom(roomId) {
    socketService.publish(`/app/room/leave/${roomId}`, { roomId });
  }
}

export const lobbyService = new LobbyService();