// pages/lobby/stages/LobbyStage.jsx
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import EditRoomModal from "../../../components/modal/editRoomModal";

import ChatPanel from "../../../components/Lobby/ChatPanel";
import VideoGrid from "../../../components/Lobby/VideoGrid";

import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";

import { lobbyService } from "../../../api/services/lobby.service";
import { lobbyManager } from "../../../hooks/lobby/lobbyManager";
import { useAppStore, useRoomStore } from "../../../store";

const toStr = (v) => String(v ?? "").trim();

const getSessionUserId = () =>
  toStr(
    sessionStorage.getItem("userId") ||
      sessionStorage.getItem("user_id") ||
      sessionStorage.getItem("id") ||
      "",
  );

// ✅ 핵심: 여기서 userList를 받아서 "지금 이 렌더의 값"으로 userId를 결정 (memo 캐시 금지)
const resolveMyUserId = ({ storeUserId, hookValue, userList }) => {
  const s = toStr(storeUserId);
  if (s) return s;

  const ss = getSessionUserId();
  if (ss) return ss;

  const hv = toStr(hookValue);
  if (!hv) return "";

  const list = Array.isArray(userList) ? userList : [];

  // hook이 userId인 경우
  const byId = list.find((u) => toStr(u?.userId) === hv);
  if (byId?.userId != null) return toStr(byId.userId);

  // hook이 identity/nickName인 경우 (ex: Player1)
  const byNick = list.find((u) => toStr(u?.nickName) === hv);
  if (byNick?.userId != null) return toStr(byNick.userId);

  // 마지막 fallback
  return hv;
};

export default function LobbyStage({ roomId }) {
  const navigate = useNavigate();

  const { participants, myUserId: myUserIdFromHook } = useParticipants();

  // ✅ roomSlice
  const joinPassword = useRoomStore((s) => s.joinPassword);
  const setJoinPassword = useRoomStore((s) => s.setJoinPassword);

  // ✅ lobbySlice
  const userList = useAppStore((s) => s.userList);
  const myUserIdFromStore = useAppStore((s) => s.myUserId);
  const roomInfoFromStore = useAppStore((s) => s.roomInfo);

  const hostId = toStr(roomInfoFromStore?.hostId);

  // ✅✅✅ 방장 인식의 "내 userId"는 렌더마다 계산 (userList in-place 갱신에도 안전)
  const myUserIdResolved = resolveMyUserId({
    storeUserId: myUserIdFromStore,
    hookValue: myUserIdFromHook,
    userList,
  });

  const { userIdToIdentity } = useIdentityMapper(userList);

  // ✅ 채팅/표시용 identity (userId -> identity)
  const myIdentity = useMemo(() => {
    const uid = toStr(myUserIdResolved);
    if (!uid) return "";
    return toStr(userIdToIdentity(uid));
  }, [myUserIdResolved, userIdToIdentity]);

  // ✅✅ 방장 판정: (원래 의도대로) userId vs userId 비교
  const isHost = useMemo(() => {
    const hid = toStr(hostId);
    const me = toStr(myUserIdResolved);
    return Boolean(hid) && Boolean(me) && hid === me;
  }, [hostId, myUserIdResolved]);

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
  });

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);

  const myInfo = useMemo(() => {
    const me = toStr(myUserIdResolved);
    if (!me) return null;
    return (userList || []).find((u) => toStr(u?.userId) === me) ?? null;
  }, [userList, myUserIdResolved]);

  const isReady = useMemo(() => {
    if (isHost) return false;
    return Boolean(myInfo?.isReady);
  }, [isHost, myInfo?.isReady]);

  const allReady = useMemo(() => {
    const hid = toStr(roomInfoFromStore?.hostId);
    const list = Array.isArray(userList) ? userList : [];

    const max = Number(roomInfoFromStore?.maxUsers ?? 0);
    const currentFromRoomInfo = Number(roomInfoFromStore?.currentUsers ?? 0);
    const current =
      Number.isFinite(currentFromRoomInfo) && currentFromRoomInfo > 0
        ? currentFromRoomInfo
        : list.length;

    if (!Number.isFinite(max) || max <= 0) return false;
    if (current < max) return false;

    const nonHostUsers = list.filter((u) => toStr(u?.userId) !== hid);
    if (nonHostUsers.length === 0) return false;

    return nonHostUsers.every((u) => Boolean(u?.isReady));
  }, [
    roomInfoFromStore?.hostId,
    roomInfoFromStore?.maxUsers,
    roomInfoFromStore?.currentUsers,
    userList,
  ]);

  const { initialIsPrivate, initialPin } = useMemo(() => {
    const jp = toStr(joinPassword);
    if (!jp) return { initialIsPrivate: false, initialPin: "" };
    return { initialIsPrivate: true, initialPin: jp };
  }, [joinPassword]);

  const handleSelectUser = useCallback((userIdOrIdentity) => {
    setSelectedUserId(userIdOrIdentity);
  }, []);

  const handleRoomSetting = useCallback(() => {
    if (!isHost) return;
    setIsEditRoomModalOpen(true);
  }, [isHost]);

  const handleCloseEditRoomModal = useCallback(
    () => setIsEditRoomModalOpen(false),
    [],
  );

  const handleSubmitEditRoom = useCallback(
    async ({ maxUsers, isPrivate, pin }) => {
      if (!isHost) return;

      const payload = {
        title: roomInfoFromStore.title,
        maxUsers: Number.parseInt(String(maxUsers), 10),
        isPrivate: Boolean(isPrivate),
        pin: isPrivate ? String(pin ?? "") : "",
      };

      await lobbyManager.updateRoom(payload);

      setJoinPassword(isPrivate ? String(pin ?? "") : "");
      setIsEditRoomModalOpen(false);

      const jp = toStr(isPrivate ? pin : "");
      await lobbyManager.fetchRoomInfo(roomId, jp);
    },
    [isHost, roomInfoFromStore.title, roomId, setJoinPassword],
  );

  const handleReadyToggle = useCallback(() => {
    if (!roomId) return;
    if (isHost) return;
    lobbyService.toggleReady(roomId);
  }, [roomId, isHost]);

  const handleStartGame = useCallback(() => {
    if (!roomId) return;
    if (!isHost) return;
    if (!allReady) return;
    lobbyService.startGame(roomId);
  }, [roomId, isHost, allReady]);

  const handleLeave = useCallback(async () => {
    if (!roomId) return;
    try {
      lobbyService.leaveRoom(roomId);
    } catch (e) {
      console.error("leaveRoom 실패:", e);
    } finally {
      navigate("/main", { replace: true });
    }
  }, [roomId, navigate]);

  const handleOpenDeviceSetting = useCallback(() => {
    window.dispatchEvent(new Event("open-device-setting"));
  }, []);

  const roomTitle = roomInfoFromStore?.title || "Lobby";
  const currentUsers = Number(roomInfoFromStore?.currentUsers ?? 0);
  const maxUsers = Number(roomInfoFromStore?.maxUsers ?? 6);

  const primaryAction = useMemo(() => {
    if (isHost) {
      const disabled = !allReady;
      return {
        label: disabled ? "WAITING" : "START",
        onClick: disabled ? undefined : handleStartGame,
        disabled,
        variant: "primary",
        sub: disabled
          ? "All players must be READY to start."
          : "Starting the game.",
      };
    }
    return {
      label: isReady ? "CANCEL" : "READY",
      onClick: handleReadyToggle,
      disabled: false,
      variant: isReady ? "secondary" : "primary",
      sub: isReady ? "You are READY." : "Set status to READY.",
    };
  }, [isHost, allReady, isReady, handleStartGame, handleReadyToggle]);

  return (
    <>
      <style>{`
        .lobby-terminal-root {
          width: 100%;
          height: 100vh;
          background-color: var(--color-bg-dark);
          background-image:
            radial-gradient(circle at center, rgba(100, 0, 0, 0.2) 0%, var(--color-bg-dark) 80%),
            url('https://www.transparenttextures.com/patterns/stardust.png');
          color: var(--color-red);
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
        }

        .lobby-terminal-console {
          font-family: 'Orbitron', 'Noto Sans KR', sans-serif;
          width: 95%;
          max-width: 1400px;
          height: 90vh;
          background: var(--color-panel-metal);
          border: 4px solid #331111;
          border-image: linear-gradient(to bottom right, #662222, #220505, #662222) 1;
          box-shadow: inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255, 0, 0, 0.15);
          display: flex;
          flex-direction: column;
          padding: 20px;
          position: relative;
        }

        .lobby-terminal-console::before,
        .lobby-terminal-console::after {
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;
          background: #220505;
          border: 2px solid #552222;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.8);
        }
        .lobby-terminal-console::before { top: 10px; left: 10px; }
        .lobby-terminal-console::after  { top: 10px; right: 10px; }

        .lobby-top-status-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 8px;
          border-bottom: 2px solid var(--color-red-dim);
          margin-bottom: 20px;
          gap: 16px;
        }

        .lobby-ship-info h1 {
          font-size: 2.6rem;
          text-shadow: 0 0 15px var(--color-red);
          color: var(--color-neon-white);
          margin: 0;
        }

        .lobby-ship-sub {
          font-size: 0.6rem;
          opacity: 0.78;
          color: var(--panel-accent);
        }

        .lobby-system-readout {
          text-align: right;
          font-size: 0.85rem;
          color: var(--color-red-dark);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 420px;
          align-items: flex-end;
        }

        .lobby-top-actions {
          font-family: 'Orbitron', 'Noto Sans KR', sans-serif;
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        .lobby-mini-btn {
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          color: #fff;
          font-size: 0.9rem;
          cursor: pointer;
          border-bottom: 4px solid #000;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          white-space: nowrap;
          letter-spacing: 0.2px;
        }
        .lobby-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }
        .lobby-mini-btn.danger {
          border-color: var(--color-red);
          text-shadow: 0 0 6px rgba(255,0,0,0.85);
        }

        .lobby-main-deck {
          display: flex;
          flex: 1;
          gap: 25px;
          overflow: hidden;
          min-height: 0;
        }

        .lobby-holo-screen {
          flex: 3;
          background: rgba(20, 0, 0, 0.6);
          border: 1px solid var(--color-red);
          box-shadow: inset 0 0 30px rgba(255, 0, 0, 0.2), 0 0 20px rgba(255, 0, 0, 0.1);
          position: relative;
          overflow: hidden;
          padding: 20px;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }

        .lobby-holo-body {
          position: relative;
          z-index: 3;
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          gap: 12px;
        }

        .lobby-control-deck {
          flex: 1;
          background: rgba(10, 5, 5, 0.88);
          border: 1px solid rgba(255,0,0,0.9);
          box-shadow: inset 0 0 20px rgba(0,0,0,0.5);
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 320px;
          min-height: 0;
        }

        .lobby-chat-wrap {
          display: flex;
          justify-content: center;
          align-items: stretch;
          flex: 1;
          min-height: 0;
        }

        .lobby-section-line {
          width: 280px;
          height: 2px;
          margin: 1px auto 0;
          background: linear-gradient(
            90deg,
            rgba(255,0,0,0.0),
            rgba(255,0,0,0.95),
            rgba(255,0,0,0.0)
          );
          box-shadow:
            0 0 8px rgba(255,0,0,0.45),
            0 0 20px rgba(255,0,0,0.25);
        }

        .lobby-primary-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding-top: 10px;
        }

        .lobby-phys-btn {
          width: 280px;
          padding: 7px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          border-bottom: 4px solid #000;
          color: white;
          font-size: 1.05rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          user-select: none;
        }

        .lobby-phys-btn.primary {
          background: linear-gradient(to bottom, #550000, #220000);
          border-color: var(--color-red);
          text-shadow: 0 0 5px rgba(255,0,0,0.75);
        }

        .lobby-phys-btn.secondary {
          background: linear-gradient(to bottom, #330000, #1a0000);
          border-color: var(--color-red-dark);
          text-shadow: 0 0 5px rgba(179,0,0,0.75);
        }

        .lobby-phys-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
          filter: grayscale(0.1);
        }

        @media (max-width: 1100px) {
          .lobby-system-readout { min-width: 320px; }
          .lobby-main-deck { flex-direction: column; }
          .lobby-control-deck { min-width: unset; }
          .lobby-phys-btn,
          .lobby-section-line { width: min(420px, 100%); }
        }
      `}</style>

      <div className="lobby-terminal-root">
        <div className="lobby-terminal-console">
          <header className="lobby-top-status-bar">
            <div className="lobby-ship-info">
              <h1>{roomTitle}</h1>
              <div className="lobby-ship-sub">
                STATUS: {isHost ? "HOST" : "GUEST"} · USERS {currentUsers} /{" "}
                {maxUsers}
                {initialIsPrivate ? " · SECURITY: 🔒" : " · SECURITY: OPEN"}
              </div>
            </div>

            <div className="lobby-system-readout">
              <div className="lobby-top-actions">
                <button
                  type="button"
                  className="lobby-mini-btn"
                  onClick={handleOpenDeviceSetting}
                >
                  DEVICE
                </button>

                {isHost && (
                  <button
                    type="button"
                    className="lobby-mini-btn"
                    onClick={handleRoomSetting}
                  >
                    SETTINGS
                  </button>
                )}

                <button
                  type="button"
                  className="lobby-mini-btn danger"
                  onClick={handleLeave}
                >
                  LEAVE
                </button>
              </div>
            </div>
          </header>

          <main className="lobby-main-deck">
            <section className="lobby-holo-screen scanline-effect">
              <div className="lobby-holo-body">
                <VideoGrid
                  participants={participants}
                  maxPlayers={maxUsers}
                  selectedUserId={selectedUserId}
                  onSelectUser={handleSelectUser}
                />
              </div>
            </section>

            <aside className="lobby-control-deck">
              <div className="lobby-chat-wrap">
                <ChatPanel
                  messages={lkMessages}
                  isOpen={true}
                  onClose={() => {}}
                  onSendMessage={sendMessage}
                  currentUserId={myIdentity || "unknown"}
                  disabled={false}
                />
              </div>

              <div className="lobby-section-line" />

              <div className="lobby-primary-wrap">
                <button
                  type="button"
                  className={`lobby-phys-btn ${primaryAction.variant}`}
                  onClick={primaryAction.onClick}
                  disabled={primaryAction.disabled}
                  title={primaryAction.sub}
                >
                  {primaryAction.label}
                </button>
              </div>
            </aside>
          </main>
        </div>
      </div>

      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={handleCloseEditRoomModal}
        onSubmit={handleSubmitEditRoom}
        currentTitle={roomInfoFromStore.title}
        initialMaxUsers={roomInfoFromStore.maxUsers}
        initialIsPrivate={initialIsPrivate}
        initialPin={initialPin}
      />
    </>
  );
}
