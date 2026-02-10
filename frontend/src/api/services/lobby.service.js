// src/api/services/lobby.service.js
import { useAppStore } from "../../store";
import { gameService } from "./game.service";
import { socketService } from "./socket.service";

const getSessionUserId = () => {
  return (
    sessionStorage.getItem("userId") ||
    sessionStorage.getItem("user_id") ||
    sessionStorage.getItem("id") ||
    ""
  );
};

class LobbyService {
  constructor() {
    this.lastReadyTime = 0;
    this.currentRoomId = null;
    this.personalSubKey = "";
  }

  ensurePersonalSubscribe(roomId, userId) {
    const rid = String(roomId ?? "").trim();
    const uid = String(userId ?? "").trim();
    if (!rid || !uid) return;

    const key = `${rid}|${uid}`;
    if (this.personalSubKey === key) return;
    this.personalSubKey = key;

    socketService.subscribe(`/topic/room/${rid}/${uid}`, (message) => {
      this.handlePersonalMessage(message);
    });
  }

  enterLobby(roomId) {
    const rid = String(roomId ?? "").trim();
    if (!rid) {
      console.warn("⚠️ enterLobby: roomId가 없습니다.");
      return;
    }

    this.currentRoomId = rid;

    const userId = getSessionUserId();

    // gameService에 roomId 저장 (필요 시)
    gameService.currentRoomId = rid;

    const store = useAppStore.getState();

    // ✅✅ 게임 중이면 lobby로 stage 덮어쓰기 금지
    if (!store.isGameStarted && store.currentStage !== "ending") {
      store.setStage("lobby");
    }

    socketService.subscribe(`/topic/room/${rid}`, (message) => {
      this.handleRoomMessage(message);
    });

    if (userId) {
      this.ensurePersonalSubscribe(rid, userId);
    } else {
      console.warn("⚠️ userId가 없어 개인 메시지 구독을 건너뜁니다.");
    }
  }

  handleRoomMessage(message) {
    const { type, data } = message || {};
    const store = useAppStore.getState();
    //console.log("전체:", message);

    // ✅✅ 게임 시작 이후 “모든 게임 브로드캐스트”는 gameService로 위임
    // - 여기서 stage를 건드리지 않는다
    if (
      type === "GAME_PHASE" ||
      type === "PLAYER_DEATH" ||
      type === "GAME_OVER" ||
      type === "AI_RESULT"
    ) {
      gameService.handleRoomMessage(message);
      return;
    }

    switch (type) {
      case "ROOM_ENTER": {
        const incomingUserId = String(message?.userId ?? "").trim();
        if (incomingUserId) {
          const currentUserId = getSessionUserId();
          if (!currentUserId) {
            store.setMyUserId(incomingUserId);

            const rid = String(this.currentRoomId ?? "").trim();
            if (rid) {
              this.ensurePersonalSubscribe(rid, incomingUserId);
            } else {
              console.warn(
                "⚠️ currentRoomId가 없어 개인구독 보강을 못했습니다.",
              );
            }
          }
        }
        break;
      }

      case "GAME_STATUS":
        // store에 이 함수가 있어야 함 (없으면 slices에 추가해야 함)
        store.updateRoomStatus?.(data);
        break;

      case "ROOMS_CHAT":
        store.addChatMessage?.(data);
        break;

      default:
        break;
    }
  }

  handlePersonalMessage(message) {
    const { type } = message || {};
    //console.log("개인:", message);

    // 개인 게임 메시지는 gameService에서 처리
    if (
      type === "GAME_START" ||
      type === "ALIEN_PICK" ||
      type === "VIDEO_VIEW" ||
      type === "SYS_PICK" ||
      type === "ALL_ROLES"
    ) {
      gameService.handlePersonalMessage(message);
      return;
    }

    switch (type) {
      case "HOST_CHANGED": {
        const store = useAppStore.getState();
        store.setRoomInfo({ hostId: message?.data?.newHostId });
        break;
      }

      case "KICKED":
        alert("방에서 강퇴되었습니다.");
        window.dispatchEvent(new Event("leave-room"));
        break;

      default:
        break;
    }
  }

  toggleReady(roomId) {
    const now = Date.now();
    if (now - this.lastReadyTime < 1000) return false;
    this.lastReadyTime = now;
    socketService.publish(`/app/room/ready/${roomId}`, { roomId });
    return true;
  }

  startGame(roomId) {
    socketService.publish(`/app/rooms/start/${roomId}`, {});
  }

  leaveRoom(roomId) {
    socketService.publish(`/app/room/leave/${roomId}`, { roomId });
    socketService.disconnect();

    this.currentRoomId = null;
    this.personalSubKey = "";
  }
}

export const lobbyService = new LobbyService();
