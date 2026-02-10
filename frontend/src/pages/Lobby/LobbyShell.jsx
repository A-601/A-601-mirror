// src/pages/Lobby/LobbyShell.jsx

import {
  LiveKitRoom,
  RoomAudioRenderer,
  useRoomContext,
} from "@livekit/components-react";
import "@livekit/components-styles";

import { RoomEvent, Track } from "livekit-client";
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

  // ✅ 모달 열릴 때 "현재 LiveKit 로컬 publish 상태"를 읽어 초기값으로 내려준다
  const currentAV = useMemo(() => {
    const lp = room?.localParticipant;
    if (!lp) {
      return {
        currentVideoEnabled: false,
        currentAudioEnabled: false,
        currentSelectedVideoDevice: null,
        currentSelectedAudioDevice: null,
      };
    }

    const camPub = lp.getTrackPublication?.(Track.Source.Camera);
    const micPub = lp.getTrackPublication?.(Track.Source.Microphone);

    const currentVideoEnabled = camPub ? !camPub.isMuted : false;
    const currentAudioEnabled = micPub ? !micPub.isMuted : false;

    return {
      currentVideoEnabled,
      currentAudioEnabled,
      currentSelectedVideoDevice: null,
      currentSelectedAudioDevice: null,
    };
  }, [room, isOpen]);

  const handleComplete = useCallback(
    async ({
      videoEnabled,
      audioEnabled,
      selectedVideoDevice,
      selectedAudioDevice,
    }) => {
      try {
        const lp = room?.localParticipant;
        if (!lp) {
          onClose?.();
          return;
        }

        // ✅ Camera: enable 시 deviceId까지 반영
        if (videoEnabled) {
          await lp.setCameraEnabled(true, {
            deviceId: selectedVideoDevice
              ? { exact: selectedVideoDevice }
              : undefined,
          });
        } else {
          await lp.setCameraEnabled(false);
        }

        // ✅ Mic: enable 시 deviceId까지 반영
        if (audioEnabled) {
          await lp.setMicrophoneEnabled(true, {
            deviceId: selectedAudioDevice
              ? { exact: selectedAudioDevice }
              : undefined,
          });
        } else {
          await lp.setMicrophoneEnabled(false);
        }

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
      currentVideoEnabled={currentAV.currentVideoEnabled}
      currentAudioEnabled={currentAV.currentAudioEnabled}
      currentSelectedVideoDevice={currentAV.currentSelectedVideoDevice}
      currentSelectedAudioDevice={currentAV.currentSelectedAudioDevice}
    />
  );
}

/**
 * ✅✅ DeadPublishGuard (기존 기능 유지 + 추가 기능)
 * - 내가 죽으면 내 A/V 송신 차단 (기존 유지)
 * - 모든 게임이 끝나고 로비로 돌아오면(= stage 'lobby' 또는 isGameStarted=false)
 *   카메라/마이크를 다시 켬
 */
function DeadPublishGuard() {
  const room = useRoomContext();

  const myUserId = useAppStore((s) => s.myUserId);
  const deadUserIds = useAppStore((s) => s.deadUserIds);

  // ✅ 추가: 스테이지/게임상태로 "로비 복귀"를 감지
  const currentStage = useAppStore((s) => s.currentStage);
  const isGameStarted = useAppStore((s) => s.isGameStarted);

  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return false;
    return (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

  useEffect(() => {
    if (!room?.localParticipant) return;

    const lp = room.localParticipant;

    // ✅ 1) 내가 죽었으면 강제로 송신 OFF (기존 유지)
    if (isMeDead) {
      lp.setCameraEnabled(false).catch(() => {});
      lp.setMicrophoneEnabled(false).catch(() => {});
      lp.setScreenShareEnabled?.(false)?.catch?.(() => {});
      return;
    }

    /**
     * ✅ 2) 게임 종료 후 로비 복귀 시 A/V 복구
     * - stage가 lobby로 돌아오거나
     * - gameStarted가 false로 내려가면
     *   => 카메라/마이크 ON
     *
     * (둘 다 걸어두면 stage/flag 업데이트 순서 레이스에도 안전)
     */
    const shouldRestore = currentStage === "lobby" || isGameStarted === false;
    if (!shouldRestore) return;

    lp.setCameraEnabled(true).catch(() => {});
    lp.setMicrophoneEnabled(true).catch(() => {});
  }, [room, isMeDead, currentStage, isGameStarted]);

  return null;
}

function RemoteAudioSubscriptionGate({ canHearRemoteAudio }) {
  const room = useRoomContext();

  useEffect(() => {
    if (!room) return;

    const setAudioSubscribedForParticipant = (p) => {
      if (!p?.audioTrackPublications) return;
      for (const pub of p.audioTrackPublications.values()) {
        try {
          // 핵심: 구독 자체를 on/off
          pub.setSubscribed(Boolean(canHearRemoteAudio));
        } catch {
          // ignore
        }
      }
    };

    const applyToAllRemoteParticipants = () => {
      for (const p of room.remoteParticipants.values()) {
        setAudioSubscribedForParticipant(p);
      }
    };

    // 즉시 반영
    applyToAllRemoteParticipants();

    // 이후 참가자/트랙 변경에도 현재 정책 반영
    const onParticipantConnected = (p) => {
      setAudioSubscribedForParticipant(p);
    };

    const onTrackPublished = (pub, p) => {
      // pub.kind === 'audio' 인 경우만 빠르게 처리
      if (pub?.kind === "audio") {
        try {
          pub.setSubscribed(Boolean(canHearRemoteAudio));
        } catch {
          // ignore
        }
        return;
      }
      // 안전망: 오디오 외에도 참가자 전체 적용(메타/타이밍 이슈 방지)
      setAudioSubscribedForParticipant(p);
    };

    const onTrackSubscribed = (_track, pub, p) => {
      // 어떤 이유로든 audio가 구독되면 정책 재적용(레이스 방지)
      if (pub?.kind === "audio") {
        try {
          pub.setSubscribed(Boolean(canHearRemoteAudio));
        } catch {
          // ignore
        }
      } else {
        setAudioSubscribedForParticipant(p);
      }
    };

    room.on(RoomEvent.ParticipantConnected, onParticipantConnected);
    room.on(RoomEvent.TrackPublished, onTrackPublished);
    room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);

    return () => {
      room.off(RoomEvent.ParticipantConnected, onParticipantConnected);
      room.off(RoomEvent.TrackPublished, onTrackPublished);
      room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
    };
  }, [room, canHearRemoteAudio]);

  return null;
}

export default function LobbyShell() {
  const navigate = useNavigate();
  const { roomId: roomIdFromUrl } = useParams();

  const kickout = useLobbyKickout();

  // 현재 스테이지
  const currentStage = useAppStore((s) => s.currentStage);

  // lobby/morning/night 에서만 원격 오디오 허용
  const canHearRemoteAudio = useMemo(() => {
    return (
      currentStage === "lobby" ||
      currentStage === "morning" ||
      currentStage === "night"
    );
  }, [currentStage]);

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

  // 공통: “끊김/오류 발생 시 튀겨내기”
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

  // socket 레벨 disconnect 감지해서 튀겨내기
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

  // 6) LiveKit 정보 없으면 로딩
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
        width: "100vw",        // 100% 대신 vw 사용
        height: "100vh",       // 100% 대신 vh 사용
        position: "fixed",     // 부모 레이아웃을 무시하고 화면에 고정
        top: 0,
        left: 0,
        background: "transparent",
        zIndex: 50,            // 배경보다는 위, 모달보다는 아래
      }}
    >
      <LiveKitRoom
        video
        audio
        token={token}
        serverUrl={serverUrl}
        connect
        data-lk-theme="default"
        style={{ 
          height: "100vh", 
          width: "100vw", 
          background: "transparent",
          display: "flex",
          flexDirection: "column"
        }}
      >
        {/* 렌더러는 항상 유지 */}
        <RoomAudioRenderer />

        {/* stage별로 원격 오디오 "구독" 자체를 ON/OFF (밀린 음성 재생 방지) */}
        <RemoteAudioSubscriptionGate canHearRemoteAudio={canHearRemoteAudio} />

        {/* ✅ 죽으면 내 송신 A/V 차단 + 로비 복귀 시 A/V 복구 */}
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
