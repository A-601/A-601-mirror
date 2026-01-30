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

  const { participants, myUserId: myUserIdFromHook } = useParticipants();

  // ✅ roomSlice
  const joinPassword = useRoomStore((s) => s.joinPassword);
  const setJoinPassword = useRoomStore((s) => s.setJoinPassword); // ✅ 추가

  // ✅ lobbySlice
  const userList = useAppStore((s) => s.userList);
  const myUserIdFromStore = useAppStore((s) => s.myUserId);
  const roomInfoFromStore = useAppStore((s) => s.roomInfo);

  const { userIdToIdentity } = useIdentityMapper(userList);

  const myUid = useMemo(() => {
    const a = toStr(myUserIdFromStore);
    if (a) return a;
    const b = toStr(myUserIdFromHook);
    return b;
  }, [myUserIdFromStore, myUserIdFromHook]);

  const myIdentity = useMemo(() => {
    const uid = toStr(myUid);
    if (!uid) return "";
    return toStr(userIdToIdentity(uid));
  }, [myUid, userIdToIdentity]);

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
  });

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [isEditRoomModalOpen, setIsEditRoomModalOpen] = useState(false);

  const hostId = useMemo(
    () => toStr(roomInfoFromStore?.hostId),
    [roomInfoFromStore?.hostId],
  );

  const isHost = useMemo(() => {
    const me = toStr(myUid);
    return Boolean(hostId) && Boolean(me) && hostId === me;
  }, [hostId, myUid]);

  const myInfo = useMemo(() => {
    const me = toStr(myUid);
    if (!me) return null;
    return (userList || []).find((u) => toStr(u?.userId) === me) ?? null;
  }, [userList, myUid]);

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

  // ✅✅ EditRoomModal 초기값: joinPassword로 공개/비공개 + pin 결정
  const { initialIsPrivate, initialPin } = useMemo(() => {
    const jp = toStr(joinPassword);
    if (!jp) return { initialIsPrivate: false, initialPin: "" };
    return { initialIsPrivate: true, initialPin: jp };
  }, [joinPassword]);

  const handleSelectUser = useCallback((userIdOrIdentity) => {
    setSelectedUserId(userIdOrIdentity);
  }, []);

  const handleToggleChat = useCallback(() => setIsChatOpen((p) => !p), []);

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

      // ✅ 서버 반영
      await lobbyManager.updateRoom(payload);

      // ✅✅ 여기서 "세션에 남을 joinPassword"를 갱신 (persist(sessionStorage)에 의해 자동 저장)
      // 공개면 '', 비공개면 pin
      setJoinPassword(isPrivate ? String(pin ?? "") : "");

      setIsEditRoomModalOpen(false);

      // ✅ 방 정보 재조회할 때도 "최신 joinPassword"로
      const jp = toStr(isPrivate ? pin : "");
      await lobbyManager.fetchRoomInfo(roomId, jp);
    },
    [isHost, roomInfoFromStore.title, roomId, lobbyManager, setJoinPassword],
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

  return (
    <>
      <LobbyHeader
        title={roomInfoFromStore.title || "로비"}
        currentUsers={roomInfoFromStore.currentUsers}
        maxUsers={roomInfoFromStore.maxUsers}
        isHost={isHost}
      />

      <VideoChatLayout
        participants={participants}
        maxPlayers={roomInfoFromStore.maxUsers}
        selectedUserId={selectedUserId}
        onSelectUser={handleSelectUser}
        chatMessages={lkMessages}
        isChatOpen={isChatOpen}
        onToggleChat={handleToggleChat}
        onSendMessage={sendMessage}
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
        currentTitle={roomInfoFromStore.title}
        initialMaxUsers={roomInfoFromStore.maxUsers}
        initialIsPrivate={initialIsPrivate}
        initialPin={initialPin}
      />
    </>
  );
}
