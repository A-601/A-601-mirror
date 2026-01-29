import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import VideoChatLayout from "../../../components/common/VideoChatLayout";
import ControlBar from "../../../components/Lobby/ControlBar";
import LobbyHeader from "../../../components/Lobby/LobbyHeader";
import EditRoomModal from "../../../components/modal/editRoomModal";

import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";

import { lobbyService } from "../../../api/services/lobby.service";
import { lobbyManager } from "../../../hooks/lobby/lobbyManager";
import { useAppStore, useRoomStore } from "../../../store";

const toStr = (v) => String(v ?? "").trim();

export default function LobbyStage({ roomId }) {
  const navigate = useNavigate();

  // ✅✅ useParticipants는 (participants, myUserId(백엔드), roomInfo)로 쓰는 걸 전제로
  const { participants, myUserId, roomInfo } = useParticipants();

  const joinPassword = useRoomStore((s) => s.joinPassword);

  const userList = useAppStore((s) => s.userList);
  const myUserIdFromStore = useAppStore((s) => s.myUserId);

  const {
    userIdToIdentity, // userId("1") -> "Player1"
    normalizeToUserId, // identity/userId -> userId
  } = useIdentityMapper(userList);

  // ✅ 내 userId 최종 (store 우선, 없으면 useParticipants fallback)
  const myUid = useMemo(() => {
    const a = normalizeToUserId(myUserIdFromStore);
    if (a) return a;
    const b = normalizeToUserId(myUserId);
    return b;
  }, [myUserIdFromStore, myUserId, normalizeToUserId]);

  // ✅ LiveKit 채팅용 identity
  const myIdentity = useMemo(() => {
    const uid = toStr(myUid);
    if (!uid) return "";
    return toStr(userIdToIdentity(uid));
  }, [myUid, userIdToIdentity]);

  // ✅ Chat hook는 LK identity 기반으로 통일
  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
  });

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);

  // ✅✅ 방장 판별: GAME_STATUS.hostId === my userId
  const hostId = useMemo(() => toStr(roomInfo?.hostId), [roomInfo?.hostId]);
  const isHost = useMemo(() => {
    const me = toStr(myUid);
    return Boolean(hostId) && Boolean(me) && hostId === me;
  }, [hostId, myUid]);

  // ✅ 내 준비 상태 (host면 Ready 의미 없음)
  const myInfo = useMemo(() => {
    const me = toStr(myUid);
    if (!me) return null;
    return (userList || []).find((u) => toStr(u?.userId) === me) ?? null;
  }, [userList, myUid]);

  const isReady = useMemo(() => {
    if (isHost) return false; // ✅ 방장은 ready 개념 X
    return Boolean(myInfo?.isReady);
  }, [isHost, myInfo?.isReady]);

  // ✅ allReady: (host 제외) 전원 ready + 인원 max 충족
  const allReady = useMemo(() => {
    const hid = toStr(roomInfo?.hostId);
    const list = Array.isArray(userList) ? userList : [];

    const max = Number(roomInfo?.maxUsers ?? 0);
    const currentFromRoomInfo = Number(roomInfo?.currentUsers ?? 0);
    const current =
      Number.isFinite(currentFromRoomInfo) && currentFromRoomInfo > 0
        ? currentFromRoomInfo
        : list.length;

    if (!Number.isFinite(max) || max <= 0) return false;
    if (current < max) return false;

    const nonHostUsers = list.filter((u) => toStr(u?.userId) !== hid);
    if (nonHostUsers.length === 0) return false;

    return nonHostUsers.every((u) => Boolean(u?.isReady));
  }, [roomInfo?.hostId, roomInfo?.maxUsers, roomInfo?.currentUsers, userList]);

  const handleSelectUser = useCallback(
    (userId) => setSelectedUserId(userId),
    [],
  );
  const handleToggleChat = useCallback(() => setIsChatOpen((p) => !p), []);

  const handleRoomSetting = useCallback(() => {
    if (!isHost) return; // ✅ 방장만
    setIsEditRoomModalOpen(true);
  }, [isHost]);

  const handleCloseEditRoomModal = useCallback(
    () => setIsEditRoomModalOpen(false),
    [],
  );

  const handleSubmitEditRoom = useCallback(
    async ({ maxUsers, isPrivate, pin }) => {
      // ✅ 방장만 가능
      if (!isHost) return;

      const payload = {
        title: roomInfo.title,
        maxUsers: Number.parseInt(String(maxUsers), 10),
        isPrivate: Boolean(isPrivate),
        pin: isPrivate ? String(pin ?? "") : "",
      };

      await lobbyManager.updateRoom(payload);
      setIsEditRoomModalOpen(false);

      // 최신 룸정보 다시 로드
      const jp = toStr(joinPassword);
      await lobbyManager.fetchRoomInfo(roomId, jp);
    },
    [isHost, roomInfo.title, joinPassword, roomId],
  );

  const handleReadyToggle = useCallback(() => {
    if (!roomId) return;
    if (isHost) return; // ✅ 방장은 ready toggle 금지
    lobbyService.toggleReady(roomId);
  }, [roomId, isHost]);

  const handleStartGame = useCallback(() => {
    if (!roomId) return;
    if (!isHost) return; // ✅ 방장만 시작 가능
    if (!allReady) return; // ✅ 전원 준비 + 인원 충족일 때만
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

  return (
    <>
      <LobbyHeader
        title={roomInfo.title || "로비"}
        currentUsers={roomInfo.currentUsers}
        maxUsers={roomInfo.maxUsers}
        isHost={isHost}
      />

      <VideoChatLayout
        participants={participants}
        maxPlayers={roomInfo.maxUsers}
        selectedUserId={selectedUserId}
        onSelectUser={handleSelectUser}
        chatMessages={lkMessages}
        isChatOpen={isChatOpen}
        onToggleChat={handleToggleChat}
        onSendMessage={sendMessage}
        // ✅ 채팅 식별자는 LK identity로
        currentUserId={myIdentity || "unknown"}
        height="calc(100vh - 180px)"
        padding={16}
        childrenBottom={
          <ControlBar
            isHost={isHost}
            isReady={isReady}
            allReady={allReady}
            onDeviceSetting={() =>
              window.dispatchEvent(new Event("open-device-setting"))
            }
            onRoomSetting={handleRoomSetting}
            onReadyToggle={handleReadyToggle}
            onStartGame={handleStartGame}
            onLeave={handleLeave}
          />
        }
      />

      <EditRoomModal
        isOpen={isEditRoomModalOpen}
        onClose={handleCloseEditRoomModal}
        onSubmit={handleSubmitEditRoom}
        currentTitle={roomInfo.title}
      />
    </>
  );
}
