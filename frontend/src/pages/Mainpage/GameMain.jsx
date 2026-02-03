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
      <div className="w-full h-full flex items-center justify-center overflow-hidden px-2 sm:px-0" style={{ padding: '1.5vh 0' }}>
        {/* 터미널 콘솔 */}
        <div
          className="bg-[var(--color-panel-metal)] rounded-[10px] flex flex-col relative w-[98%] sm:w-[95%]"
          style={{
            maxWidth: '1300px',
            height: '95vh',
            maxHeight: '750px',
            border: '4px solid #331111',
            borderImage: 'linear-gradient(to bottom right, #662222, #220505, #662222) 1',
            boxShadow: 'inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255, 0, 0, 0.15)',
            padding: 'clamp(10px, 2vw, 20px)',
          }}
        >
          {/* 스크류 장식 */}
          <div className="absolute top-[10px] left-[10px] w-[15px] h-[15px] bg-[#220505] border-2 border-[#552222] rounded-full shadow-[inset_2px_2px_5px_rgba(0,0,0,0.8)] hidden sm:block" />
          <div className="absolute top-[10px] right-[10px] w-[15px] h-[15px] bg-[#220505] border-2 border-[#552222] rounded-full shadow-[inset_2px_2px_5px_rgba(0,0,0,0.8)] hidden sm:block" />

          <Header />

          {/* 메인 데크 */}
          <main className="flex flex-col lg:flex-row flex-1 overflow-hidden gap-3 lg:gap-[18px] p-1 sm:p-2 lg:p-[12px_8px_8px_8px]">
            {/* 홀로 스크린 (방 목록) */}
          <section
            className="relative overflow-hidden flex flex-col scanline-effect order-2 lg:order-1 min-h-[300px] lg:min-h-0"
            style={{
              flex: '1 1 auto',
              background: 'rgba(20, 0, 0, 0.6)',
              border: '1px solid var(--color-red)',
              boxShadow: 'inset 0 0 30px rgba(255, 0, 0, 0.2), 0 0 20px rgba(255, 0, 0, 0.1)',
              padding: 'clamp(12px, 2vw, 24px)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'clamp(12px, 2vw, 24px)',
            }}
          >
            {/* 스크린 헤더 */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0" style={{ fontFamily: 'Orbitron, sans-serif' }}>
              <h2 className="m-0 font-bold text-base sm:text-lg lg:text-[1.4rem]" style={{ color: 'var(--color-red)', letterSpacing: '1px' }}>
                {">>"} ROOM
              </h2>
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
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
            <div className="flex-1" style={{ position: 'relative', overflow: 'hidden' }}>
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
              className="flex flex-col order-1 lg:order-2 lg:w-[280px] xl:w-[320px]"
              style={{
                background: '#1a0505',
                border: '3px solid #331111',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.5)',
                padding: 'clamp(10px, 1.5vw, 15px) clamp(10px, 1.5vw, 15px) clamp(15px, 2vw, 20px)',
                gap: 'clamp(8px, 1.5vw, 13px)',
              }}
            >
              {userData && (
                <div className="hidden lg:flex flex-col gap-3 xl:gap-5 pt-8 xl:pt-14 px-3 xl:px-5 pb-3 xl:pb-5 border border-[#ff0000]/30 bg-black/40 rounded-lg shadow-[0_0_15px_rgba(255,0,0,0.1)]">
                  <div className="h-2 xl:h-4" />
                  {/* 프로필 헤더 */}
                  <div className="flex flex-col items-center gap-2 xl:gap-4 mt-3 xl:mt-5">
                    <div className="w-16 h-16 xl:w-20 xl:h-20 rounded-full border-2 border-[#ff0000] overflow-hidden shadow-[0_0_12px_rgba(255,0,0,0.5)]">
                      <img src={new URL(`../../assets/${userData.profile_image_id}.webp`, import.meta.url).href} alt="p" className="w-full h-full object-cover" />
                    </div>
                    <div className="text-center w-full">
                      <div className="text-[#ff0000] text-[10px] xl:text-[11px] opacity-70 uppercase tracking-wider mb-1">Authorized User</div>
                      <div className="text-white text-base xl:text-xl font-black truncate">{userData.nickname}</div>
                    </div>
                  </div>

                  {/* 통계 정보 */}
                  <div className="grid grid-cols-3 gap-1 xl:gap-2">
                    <div className="text-center py-2 xl:py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[8px] xl:text-[9px] text-white/50 uppercase tracking-wider mb-1">Total</div>
                      <div className="text-[#ff1c1c] text-base xl:text-lg font-bold">{userData.total_games}</div>
                    </div>
                    <div className="text-center py-2 xl:py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[8px] xl:text-[9px] text-white/50 uppercase tracking-wider mb-1">Alien</div>
                      <div className="text-[#ff1c1c] text-base xl:text-lg font-bold">{userData.wins_alien}</div>
                    </div>
                    <div className="text-center py-2 xl:py-3 bg-black/30 border border-[#ff0000]/15 rounded">
                      <div className="text-[8px] xl:text-[9px] text-white/50 uppercase tracking-wider mb-1">Human</div>
                      <div className="text-[#ff1c1c] text-base xl:text-lg font-bold">{userData.wins_human}</div>
                    </div>
                  </div>

                  {/* 마이페이지 버튼 */}
                  <button
                    onClick={() => navigate('/mypage')}
                    className="py-2 xl:py-4 text-xs xl:text-sm text-[#ff0000] hover:text-white transition-all border-[#ff0000]/60 hover:border-[#ff0000] uppercase tracking-[0.2em] bg-[#ff0000]/10 hover:bg-[#ff0000]/30 cursor-pointer shadow-[0_0_10px_rgba(255,0,0,0.2)] hover:shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                  >
                    [ MYPAGE ]
                  </button>
                </div>
              )}

              {/* 게임 룰 버튼 */}
              <button
                onClick={() => setIsRuleOpen(true)}
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-sm lg:text-[0.95rem]"
                style={{
                  marginTop: 'auto',
                  padding: 'clamp(8px, 1.5vw, 12px)',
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
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-sm lg:text-[0.95rem]"
                style={{
                  padding: 'clamp(8px, 1.5vw, 12px)',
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
                className="w-full cursor-pointer flex items-center justify-center transition-all duration-100 active:translate-y-1 active:shadow-[0_2px_5px_rgba(0,0,0,0.5)] text-sm lg:text-[0.95rem]"
                style={{
                  padding: 'clamp(8px, 1.5vw, 12px)',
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
              <div className="opacity-50 hidden lg:block" style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: '0.6rem', lineHeight: 1.4 }}>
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
