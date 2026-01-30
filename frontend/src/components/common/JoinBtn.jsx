import { message } from "antd";
import { memo, useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";

import { lobbyService } from "../../api/services/lobby.service";
import { socketService } from "../../api/services/socket.service";
import { mainManagers } from "../../hooks/main/mainManager";
import { useAppStore, useRoomStore } from "../../store";

import JoinPrivateModal from "../../components/modal/joinRoomModal";

const STATUS_CONFIG = {
  WAITING: {
    label: "승선",
    backgroundColor: "#dc2626",
    cursor: "pointer",
    disabled: false,
  },
  INGAME: {
    label: "진행중",
    backgroundColor: "#4b5563",
    cursor: "not-allowed",
    disabled: true,
  },
  FULL: {
    label: "만원",
    backgroundColor: "#4b5563",
    cursor: "not-allowed",
    disabled: true,
  },
};

const baseButtonStyle = {
  padding: "8px 24px",
  borderRadius: "8px",
  border: "none",
  color: "white",
  fontWeight: "bold",
  transition: "all 0.2s",
  fontSize: "14px",
};

const getSessionUserId = () => {
  return (
    sessionStorage.getItem("userId") ||
    sessionStorage.getItem("user_id") ||
    sessionStorage.getItem("id") ||
    ""
  );
};

const JoinBtn = memo(
  ({ roomId, title, status = "WAITING", isPrivate = false }) => {
    const navigate = useNavigate();
    const config = STATUS_CONFIG[status] || STATUS_CONFIG.WAITING;

    const setJoinInfo = useRoomStore((s) => s.setJoinInfo);
    const setMyUserId = useAppStore((s) => s.setMyUserId);

    const [pinOpen, setPinOpen] = useState(false);
    const [isJoining, setIsJoining] = useState(false);

    const doJoinFlow = useCallback(
      async (password) => {
        if (config.disabled) return;
        if (!roomId) return;
        if (isJoining) return;

        setIsJoining(true);

        try {
          // 1) 참가 정보 요청
          const res = await mainManagers.joinRoom({ roomId, password });

          if (res?.message !== "참가 성공") {
            message.warning(res?.message || "참가할 수 없습니다.");
            setIsJoining(false);
            return;
          }

          // (선택) 내 userId를 store에도 세팅 (개인 topic 구독에 도움이 됨)
          const userId = getSessionUserId();
          if (userId) setMyUserId(userId);

          // 2) LiveKit 참가 정보 + (private면) 비번 저장 (persist로 새로고침 복구 가능)
          setJoinInfo({
            roomId: res.roomId,
            liveKitUrl: res.liveKitUrl,
            token: res.token,
            joinPassword: password || "",
          });

          // 3) WebSocket 연결
          const accessToken = sessionStorage.getItem("access_token");

          // console.log('🔑 연결 정보:', {
          //   accessToken: accessToken ? '있음' : '❌ 없음',
          //   roomId: res.roomId,
          // })

          socketService.connect({
            accessToken,
            roomId: res.roomId,
            password,
            onConnected: () => {
              // console.log('✅ WebSocket 연결 성공!')

              //  userId를 넘겨 개인 topic도 구독되도록
              lobbyService.enterLobby(res.roomId, userId);

              // 로비로 이동
              navigate(`/lobby/${res.roomId}`);
            },
            onError: (error) => {
              console.error("❌ WebSocket 연결 실패:", error);
              message.error("서버 연결 실패");
              setIsJoining(false);
            },
          });
        } catch (err) {
          console.error(err);
          message.error(err?.message || "방 참가 실패");
          setIsJoining(false);
        }
      },
      [config.disabled, roomId, isJoining, setJoinInfo, navigate, setMyUserId],
    );

    const handleClick = useCallback(() => {
      if (config.disabled) return;
      if (isJoining) return;

      if (isPrivate) {
        setPinOpen(true);
        return;
      }

      doJoinFlow("");
    }, [config.disabled, isJoining, isPrivate, doJoinFlow]);

    return (
      <>
        <button
          onClick={handleClick}
          disabled={config.disabled || isJoining}
          style={{
            ...baseButtonStyle,
            backgroundColor: config.backgroundColor,
            cursor: config.disabled ? "not-allowed" : "pointer",
            opacity: isJoining ? 0.7 : 1,
          }}
        >
          {isJoining ? "연결중..." : config.label}
        </button>

        <JoinPrivateModal
          isOpen={pinOpen}
          onClose={() => setPinOpen(false)}
          onSubmit={({ pin }) => {
            setPinOpen(false);
            doJoinFlow(pin);
          }}
        />
      </>
    );
  },
);

JoinBtn.displayName = "JoinBtn";
export default JoinBtn;
