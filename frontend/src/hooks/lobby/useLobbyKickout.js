import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { socketService } from "../../api/services/socket.service";
import { useAppStore, useRoomStore } from "../../store";

export function useLobbyKickout() {
  const navigate = useNavigate();

  return useCallback(
    (reason = "unknown") => {
      try {
        console.warn("[kickout]", reason);
      } catch {}

      try {
        // 연결 정리
        socketService.disconnect();
      } catch {}

      try {
        // 상태 초기화 (게임정보 포함)
        useAppStore.getState().resetLobby?.();
        useRoomStore.getState().clearJoinInfo?.();
      } catch {}

      // lobby 라우트에서 메인으로
      navigate("/main", { replace: true });
    },
    [navigate],
  );
}
