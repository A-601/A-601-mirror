import {
  LiveKitRoom,
  RoomAudioRenderer,
  useRoomContext,
} from "@livekit/components-react";
import "@livekit/components-styles";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { DeviceSettingModal } from "../../components/modal/deviceSettingModal";

import { lobbyService } from "../../api/services/lobby.service";
import { socketService } from "../../api/services/socket.service";
import { lobbyManager } from "../../hooks/lobby/lobbyManager";

import { useLobbyKickout } from "../../hooks/lobby/useLobbyKickout";
import { useAppStore, useRoomStore } from "../../store";
import StageRouter from "./stages/StageRouter";

const getSessionUserId = () => {
  return (
    sessionStorage.getItem("userId") ||
    sessionStorage.getItem("user_id") ||
    sessionStorage.getItem("id") ||
    ""
  );
};

function DeviceSettingGate({ isOpen, onClose }) {
  const room = useRoomContext();

  const handleComplete = useCallback(
    async ({ videoEnabled, audioEnabled }) => {
      try {
        if (!room?.localParticipant) {
          onClose?.();
          return;
        }
        await room.localParticipant.setCameraEnabled(Boolean(videoEnabled));
        await room.localParticipant.setMicrophoneEnabled(Boolean(audioEnabled));
        onClose?.();
      } catch (e) {
        console.error("❌ 기기 설정 실패:", e);
        alert("기기 설정에 실패했습니다.");
      }
    },
    [room, onClose],
  );

  return (
    <DeviceSettingModal
      isOpen={isOpen}
      onClose={onClose}
      onComplete={handleComplete}
    />
  );
}

// ✅ 내가 죽으면 A/V 송신 차단
function DeadPublishGuard() {
  const room = useRoomContext();
  const myUserId = useAppStore((s) => s.myUserId);
  const deadUserIds = useAppStore((s) => s.deadUserIds);

  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return false;
    return (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

  useEffect(() => {
    if (!room?.localParticipant) return;
    if (!isMeDead) return;

    room.localParticipant.setCameraEnabled(false).catch(() => {});
    room.localParticipant.setMicrophoneEnabled(false).catch(() => {});
    room.localParticipant.setScreenShareEnabled?.(false)?.catch?.(() => {});
  }, [room, isMeDead]);

  return null;
}

export default function LobbyShell() {
  const navigate = useNavigate();
  const { roomId: roomIdFromUrl } = useParams();

  const kickout = useLobbyKickout();

  // roomSlice
  const roomIdFromStore = useRoomStore((s) => s.roomId);
  const liveKitUrl = useRoomStore((s) => s.liveKitUrl);
  const token = useRoomStore((s) => s.token);
  const joinPassword = useRoomStore((s) => s.joinPassword);
  const clearJoinInfo = useRoomStore((s) => s.clearJoinInfo);

  const roomId = roomIdFromUrl || roomIdFromStore;

  // lobbySlice
  const setRoomInfo = useAppStore((s) => s.setRoomInfo);
  const resetLobby = useAppStore((s) => s.resetLobby);
  const setMyUserId = useAppStore((s) => s.setMyUserId);
  const restoreFromSession = useAppStore((s) => s.restoreFromSession);

  // Device modal
  const [isDeviceSettingModalOpen, setIsDeviceSettingModalOpen] =
    useState(false);
  const openDeviceSetting = useCallback(
    () => setIsDeviceSettingModalOpen(true),
    [],
  );
  const closeDeviceSetting = useCallback(
    () => setIsDeviceSettingModalOpen(false),
    [],
  );

  useEffect(() => {
    const handler = () => openDeviceSetting();
    window.addEventListener("open-device-setting", handler);
    return () => window.removeEventListener("open-device-setting", handler);
  }, [openDeviceSetting]);

  // roomMeta
  const [roomMeta, setRoomMeta] = useState({ loaded: false, isPrivate: false });
  const connectAttemptKeyRef = useRef("");
  const didFetchInfoRef = useRef("");

  // LiveKit serverUrl 변환
  const serverUrl = useMemo(() => {
    if (!liveKitUrl) return null;
    return liveKitUrl
      .replace(/^ws:\/\//, "http://")
      .replace(/^wss:\/\//, "https://");
  }, [liveKitUrl]);

  // 1) 새로고침 복원(표시 유지용)
  useEffect(() => {
    restoreFromSession();
  }, [restoreFromSession]);

  // 2) userId 설정
  useEffect(() => {
    const userId = getSessionUserId();
    if (userId) setMyUserId(userId);
  }, [setMyUserId]);

  // ✅✅ 공통: “끊김/오류 발생 시 튀겨내기” 이벤트들
  useEffect(() => {
    const onLeave = () => {
      resetLobby();
      clearJoinInfo();
      navigate("/main");
    };

    const onKickout = () => kickout("server kickout");

    window.addEventListener("leave-room", onLeave);
    window.addEventListener("kickout", onKickout);

    return () => {
      window.removeEventListener("leave-room", onLeave);
      window.removeEventListener("kickout", onKickout);
    };
  }, [resetLobby, clearJoinInfo, navigate, kickout]);

  // ✅ socket 레벨 disconnect를 감지해서 튀겨내기
  useEffect(() => {
    const onWsClose = () => kickout("ws disconnected");
    window.addEventListener("ws-disconnected", onWsClose);
    return () => window.removeEventListener("ws-disconnected", onWsClose);
  }, [kickout]);

  // 3) 방 메타 확인
  useEffect(() => {
    if (!roomId) return;

    const run = async () => {
      try {
        const canJoin = await lobbyManager.checkCanJoin(roomId);
        const isPrivate = Boolean(canJoin?.isPrivate);
        setRoomMeta({ loaded: true, isPrivate });
      } catch (err) {
        console.error("방 참가 가능 여부 조회 실패:", err);
        kickout("checkCanJoin failed");
      }
    };

    run();
  }, [roomId, kickout]);

  // 4) 방 정보 조회(HTTP)
  useEffect(() => {
    if (!roomId) return;
    if (!roomMeta.loaded) return;

    const jp = String(joinPassword ?? "").trim();
    if (roomMeta.isPrivate && !jp) return;

    const fetchKey = `${roomId}|${roomMeta.isPrivate}|${jp}`;
    if (didFetchInfoRef.current === fetchKey) return;
    didFetchInfoRef.current = fetchKey;

    const fetchRoom = async () => {
      try {
        const info = await lobbyManager.fetchRoomInfo(roomId, jp);
        setRoomInfo(info);
      } catch (err) {
        console.error("방 정보 조회 실패:", err);
        kickout("fetchRoomInfo failed");
      }
    };

    fetchRoom();
  }, [roomId, roomMeta, joinPassword, setRoomInfo, kickout]);

  // 5) STOMP 연결 + enterLobby(구독 세팅)
  useEffect(() => {
    if (!roomId) {
      kickout("missing roomId");
      return;
    }

    const accessToken = sessionStorage.getItem("access_token");
    if (!accessToken) {
      kickout("missing access_token");
      return;
    }

    if (!roomMeta.loaded) return;

    const jp = String(joinPassword ?? "").trim();
    if (roomMeta.isPrivate && !jp) return;

    if (socketService.isConnected) {
      lobbyService.enterLobby(roomId);
      return;
    }

    const attemptKey = `${roomId}|${Boolean(accessToken)}|${roomMeta.isPrivate}|${jp}`;
    if (connectAttemptKeyRef.current === attemptKey) return;
    connectAttemptKeyRef.current = attemptKey;

    socketService.connect({
      accessToken,
      roomId,
      password: jp,
      onConnected: () => {
        lobbyService.enterLobby(roomId);
      },
      onError: () => {
        kickout("ws connect error");
      },
    });
  }, [roomId, joinPassword, roomMeta, kickout]);

  // 6) LiveKit 정보 없으면 튀기기
  useEffect(() => {
    if (!serverUrl || !token) return;
  }, [serverUrl, token]);

  if (!serverUrl || !token) {
    return (
      <div
        style={{
          width: "100%",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <h2 style={{ color: "#FF0000", fontSize: 24 }}>로딩 중...</h2>
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        background: "transparent",
        padding: 16,
      }}
    >
      <LiveKitRoom
        video
        audio
        token={token}
        serverUrl={serverUrl}
        connect
        data-lk-theme="default"
        style={{ height: "100%", background: "transparent" }}
        onDisconnected={() => {
          // ✅ LiveKit 끊김도 바로 튀겨내기
          kickout("livekit disconnected");
        }}
      >
        <RoomAudioRenderer />
        <DeadPublishGuard />

        <StageRouter roomId={roomId} />

        <DeviceSettingGate
          isOpen={isDeviceSettingModalOpen}
          onClose={closeDeviceSetting}
        />
      </LiveKitRoom>
    </div>
  );
}
