// src/pages/Main/GameMain.jsx
import { message } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import SearchInput from "../../components/MainPage/Input";
import MainActionButton from "../../components/MainPage/MainActionButton";
import RoomListContainer from "../../containers/RoomListContainer";

import CreateRoomModal from "../../components/modal/createRoomModal";
import JoinRoomModal from "../../components/modal/joinRoomModal";
import RuleModal from "../../components/modal/ruleModal";

import MainBackground from "../../components/common/mainBackground";

import { useJoinRoomFlow, useMainActions } from "../../hooks/main/mainManager";
import { useRoomStore } from "../../store";

import { switchToMainBgm } from "../../utils/bgm";

export default function GameMain() {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchKeyword, setSearchKeyword] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [isRuleOpen, setIsRuleOpen] = useState(false);

  const [roomsSnapshot, setRoomsSnapshot] = useState([]);

  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [joinTarget, setJoinTarget] = useState({ roomId: "", title: "" });

  const setJoinInfo = useRoomStore((s) => s.setJoinInfo);

  useEffect(() => {
    switchToMainBgm();
  }, []);

  useEffect(() => {
    if (location.pathname === "/main") {
      setRefreshKey((v) => v + 1);
    }
  }, [location.pathname]);

  // ✅ 공통 join flow
  const joinFlow = useJoinRoomFlow({
    navigate,
    messageApi: message,
    setJoinInfo,
  });

  const { handleSearch, handleRefresh, handleQuickStart } = useMainActions({
    messageApi: message,
    roomsSnapshot,
    setSearchKeyword,
    setRefreshKey,
    joinFlow,
  });

  const handleRoomCreated = useCallback(() => {
    setIsCreateRoomOpen(false);
    setRefreshKey((v) => v + 1);
  }, []);

  const handleJoinPublic = useCallback(
    async (roomId) => {
      await joinFlow({ roomId, password: "" });
    },
    [joinFlow],
  );

  const handleOpenPrivateJoin = useCallback(({ roomId, title }) => {
    const rid = String(roomId ?? "").trim();
    if (!rid) return message.error("roomId가 없습니다.");

    setJoinTarget({ roomId: rid, title: String(title ?? "") });
    setIsJoinModalOpen(true);
  }, []);

  const handleSubmitPrivateJoin = useCallback(
    async ({ pin }) => {
      const rid = String(joinTarget?.roomId ?? "").trim();
      const pw = String(pin ?? "").trim();

      if (!rid) return message.error("roomId가 없습니다.");
      if (!pw) return message.warning("PIN을 입력해주세요.");

      setIsJoinModalOpen(false);
      await joinFlow({ roomId: rid, password: pw });
    },
    [joinTarget, joinFlow],
  );

  return (
    <MainBackground>
      <div className="w-full h-full flex flex-col items-center justify-center">
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 12,
            padding: "16px 0",
          }}
        >
          <SearchInput onSearch={handleSearch} />

          <MainActionButton
            label="빠른참가하기"
            color="#870D0F"
            onClick={handleQuickStart}
          />
          <MainActionButton
            label="방 생성하기"
            color="#870D0F"
            onClick={() => setIsCreateRoomOpen(true)}
          />
          <MainActionButton
            label="룰"
            color="#870D0F"
            onClick={() => setIsRuleOpen(true)}
          />
          <MainActionButton label="⟳" color="#870D0F" onClick={handleRefresh} />
        </div>

        <RoomListContainer
          searchKeyword={searchKeyword}
          refreshKey={refreshKey}
          onRoomsChange={setRoomsSnapshot}
          onJoinPublic={handleJoinPublic}
          onOpenPrivateJoin={handleOpenPrivateJoin}
        />

        <CreateRoomModal
          isOpen={isCreateRoomOpen}
          onClose={() => setIsCreateRoomOpen(false)}
          onCreated={handleRoomCreated}
        />

        <RuleModal isOpen={isRuleOpen} onClose={() => setIsRuleOpen(false)} />

        <JoinRoomModal
          isOpen={isJoinModalOpen}
          onClose={() => setIsJoinModalOpen(false)}
          onSubmit={handleSubmitPrivateJoin}
          roomTitle={joinTarget?.title}
        />
      </div>
    </MainBackground>
  );
}
