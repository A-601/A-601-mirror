// src/pages/Main/GameMain.jsx
import { message } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import SearchInput from "../../components/MainPage/Input";
import RoomListContainer from "../../containers/RoomListContainer";

import CreateRoomModal from "../../components/modal/createRoomModal";
import JoinRoomModal from "../../components/modal/joinRoomModal";
import RuleModal from "../../components/modal/ruleModal";

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRotateRight } from '@fortawesome/free-solid-svg-icons';

import MainBackground from "../../components/common/mainBackground";
import Header from "../../components/common/Header";

import { useJoinRoomFlow, useMainActions } from "../../hooks/main/mainManager";
import { useRoomStore } from "../../store";

import { switchToMainBgm } from "../../utils/bgm";
import { userService } from "@/api/services/user.service";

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
    const muted = localStorage.getItem('bgmMuted') === 'true';
    if (!muted) {
      switchToMainBgm();
    }
  }, []);

  useEffect(() => {
    if (location.pathname === "/main") {
      setRefreshKey((v) => v + 1);
    }
  }, [location.pathname]);

  const [userData, setUserData] = useState(null);

  useEffect(() => {
    // 마이페이지 정보 불러오기
    const fetchUser = async () => {
      try {
        const data = await userService.getProfile();
        setUserData(data);
      } catch (e) { console.error(e); }
    };
    fetchUser();
  }, []);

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
      {/* 부모가 이미 flex center이므로 여기서는 꽉 채우기만 하면 됩니다 */}
      <div className="w-full h-full flex items-center justify-center">
        {/* 터미널 콘솔 메인 박스 */}
        <div
          className="bg-[var(--color-panel-metal)] rounded-[10px] flex flex-col relative"
          style={{
            width: '1240px', // DESIGN_WIDTH(1280)에 맞춘 고정폭
            height: '750px', // DESIGN_HEIGHT에 맞춘 고정높이
            border: '4px solid #331111',
            padding: '20px',
          }}
        >
          {/* 스크류 장식 */}
          <div className="absolute top-[10px] left-[10px] w-[15px] h-[15px] bg-[#220505] border-2 border-[#552222] rounded-full shadow-[inset_2px_2px_5px_rgba(0,0,0,0.8)]" />
          <div className="absolute top-[10px] right-[10px] w-[15px] h-[15px] bg-[#220505] border-2 border-[#552222] rounded-full shadow-[inset_2px_2px_5px_rgba(0,0,0,0.8)]" />

          <Header />

          {/* 메인 데크 */}
          <main className="flex flex-row flex-1 overflow-visible gap-[18px] p-[12px_8px_8px_8px]">
            {/* 홀로 스크린 (방 목록) */}
          <section
            className="relative overflow-visible flex flex-col scanline-effect"
            style={{
              flex: '1 1 auto',
              background: 'rgba(20, 0, 0, 0.6)',
              border: '1px solid var(--color-red)',
              boxShadow: 'inset 0 0 30px rgba(255, 0, 0, 0.2), 0 0 20px rgba(255, 0, 0, 0.1)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
            }}
          >
            {/* 스크린 헤더 */}
            <div className="flex flex-row justify-between items-center" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              <h2 className="m-0 font-bold text-[1.4rem]" style={{ color: 'var(--color-red)', letterSpacing: '1px' }}>
                {">>"} ROOM
              </h2>
              <div className="flex items-center gap-3">
                <SearchInput onSearch={handleSearch} />
                <button
                  onClick={handleRefresh}
                  className="text-[var(--color-red-dark)] hover:text-[var(--color-red)] transition-colors cursor-pointer bg-transparent border-none"
                  title="새로고침"
                >
                  <FontAwesomeIcon icon={faArrowRotateRight} size="lg" />
                </button>
              </div>
            </div>

            {/* 방 목록 컨테이너 */}
            <div className="flex-1" style={{ position: 'relative', overflow: 'visible' }}>
              <RoomListContainer
                searchKeyword={searchKeyword}
                refreshKey={refreshKey}
                onRoomsChange={setRoomsSnapshot}
                onJoinPublic={handleJoinPublic}
                onOpenPrivateJoin={handleOpenPrivateJoin}
              />
            </div>
          </section>

            {/* 컨트롤 데크 */}
            <aside
              className="flex flex-col w-[280px] shrink-0"
              style={{
                background: '#1a0505',
                border: '3px solid #331111',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
                padding: '15px 15px 20px',
                gap: '12px',
              }}
            >
              {userData && (
                <div className="flex flex-col gap-5 pt-14 px-5 pb-5 border border-[#ff0000]/30 bg-black/40 rounded-lg shadow-[0_0_15px_rgba(255,0,0,0.1)]">
                  <div className="h-4" />
                  {/* 프로필 헤더 */}
                  <div className="flex flex-col items-center gap-4 mt-5">
                    <div className="w-20 h-20 rounded-full border-2 border-[#ff0000] overflow-hidden shadow-[0_0_12px_rgba(255,0,0,0.5)]">
                      <img src={new URL(`../../assets/${userData.profile_image_id}.webp`, import.meta.url).href} alt="p" className="w-full h-full object-cover" />
                    </div>
                    <div className="text-center w-full">
                      <div className="text-[#ff0000] text-[11px] opacity-70 uppercase tracking-wider mb-1">Authorized User</div>
                      <div className="text-white text-xl font-black truncate">{userData.nickname}</div>
                    </div>
                  </div>

                  {/* 통계 정보 */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="text-center py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[9px] text-white/50 uppercase tracking-wider mb-1">Total</div>
                      <div className="text-[#ff1c1c] text-lg font-bold">{userData.total_games}</div>
                    </div>
                    <div className="text-center py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[9px] text-white/50 uppercase tracking-wider mb-1">Alien</div>
                      <div className="text-[#ff1c1c] text-lg font-bold">{userData.wins_alien}</div>
                    </div>
                    <div className="text-center py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[9px] text-white/50 uppercase tracking-wider mb-1">Human</div>
                      <div className="text-[#ff1c1c] text-lg font-bold">{userData.wins_human}</div>
                    </div>
                  </div>

                  {/* 마이페이지 버튼 */}
                  <button
                    onClick={() => navigate('/mypage')}
                    className="py-4 text-sm text-[#ff0000] hover:text-white transition-all border-[#ff0000]/60 hover:border-[#ff0000] uppercase tracking-[0.2em] bg-[#ff0000]/10 hover:bg-[#ff0000]/30 cursor-pointer shadow-[0_0_10px_rgba(255,0,0,0.2)] hover:shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                  >
                    [ MYPAGE ]
                  </button>
                </div>
              )}

              {/* 게임 룰 버튼 */}
              <button
                onClick={() => setIsRuleOpen(true)}
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-[0.95rem]"
                style={{
                  marginTop: 'auto',
                  padding: '12px',
                  background: 'linear-gradient(to bottom, #550000, #220000)',
                  border: '2px solid var(--color-red)',
                  color: 'white',
                  fontFamily: 'Orbitron, sans-serif',
                  gap: '6px',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.5)',
                  textShadow: '0 0 5px var(--color-red)',
                }}
              >
                <span>📖 플레이 방법</span>
              </button>

              {/* 빠른 참가 버튼 */}
              <button
                onClick={handleQuickStart}
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-[0.95rem]"
                style={{
                  padding: '12px',
                  background: 'linear-gradient(to bottom, #550000, #220000)',
                  border: '2px solid var(--color-red)',
                  color: 'white',
                  fontFamily: 'Orbitron, sans-serif',
                  gap: '6px',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.5)',
                  textShadow: '0 0 5px var(--color-red)',
                }}
              >
                <span>🚀 빠른 참가</span>
              </button>

              {/* 방 생성 버튼 */}
              <button
                onClick={() => setIsCreateRoomOpen(true)}
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-[0.95rem]"
                style={{
                  padding: '12px',
                  background: 'linear-gradient(to bottom, #550000, #220000)',
                  border: '2px solid var(--color-red)',
                  color: 'white',
                  fontFamily: 'Orbitron, sans-serif',
                  gap: '6px',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.5)',
                  textShadow: '0 0 5px var(--color-red)',
                }}
              >
                <span>➕ 방 생성하기</span>
              </button>

              {/* 장식용 시스템 진단 - 맨 아래 */}
              <div className="opacity-50" style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: '0.6rem', lineHeight: 1.4 }}>
                // System Diagnostics // &gt; Power Distribution: Optimal &gt; Life Support: Active
                <br />
                &gt; Gravity Generator: 1.0G &gt; Last Error: [None]
              </div>
            </aside>
          </main>
        </div>

        {/* 모달들 */}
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
