// src/pages/Lobby/stages/MorningStage.jsx
import { useCallback, useEffect, useMemo, useState } from "react";

import RollModal from "../../../components/InGame/roll";
import Timer from "../../../components/InGame/Timer";
import RuleModal from "../../../components/modal/ruleModal";

import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";
import { useAppStore } from "../../../store";

import TargetCursor from "../../../components/common/TargetCursor";
import PirateModal from "../../../components/modal/pirateModal";

import ChatPanel from "../../../components/Lobby/ChatPanel";
import VideoGrid from "../../../components/Lobby/VideoGrid";

export default function MorningStage() {
  const { participants, myUserId, roomInfo } = useParticipants();
  const userList = useAppStore((s) => s.userList);

  const { userIdToIdentity, identityToUserId } = useIdentityMapper(userList);

  const myIdentity = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return "";
    return userIdToIdentity(me);
  }, [myUserId, userIdToIdentity]);

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
  });

  const myRole = useAppStore((s) => s.myRole);
  const roleType = useMemo(() => myRole ?? "HUMAN", [myRole]);

  // ✅✅ 동료 외계인 userId (GAME_START.another)
  const anotherAlien = useAppStore((s) => s.anotherAlien);
  const allyAlienUserId = useMemo(() => {
    return roleType === "ALIEN"
      ? String(anotherAlien ?? "").trim() || null
      : null;
  }, [roleType, anotherAlien]);

  const deadUserIds = useAppStore((s) => s.deadUserIds);
  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    return me && (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

  const sendMessageSafe = useCallback(
    (...args) => {
      if (isMeDead) return false;
      return sendMessage?.(...args);
    },
    [isMeDead, sendMessage],
  );

  const [selectedUserId, setSelectedUserId] = useState(null);

  const [isRuleOpen, setIsRuleOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [isPirateOpen, setIsPirateOpen] = useState(false);

  // 전역 스토어에서 처형 사용 여부 가져오기 (게임당 한 번)
  const hasPirateUsed = useAppStore((s) => s.hasPirateUsed);
  const setHasPirateUsed = useAppStore((s) => s.setHasPirateUsed);

  const openRule = useCallback(() => setIsRuleOpen(true), []);
  const closeRule = useCallback(() => setIsRuleOpen(false), []);
  const openMyRole = useCallback(() => setIsRoleOpen(true), []);
  const closeMyRole = useCallback(() => setIsRoleOpen(false), []);
  const closePirate = useCallback(() => setIsPirateOpen(false), []);

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);

  // ✅ 타이머 남은 초 추적 (오버레이 표시용)
  const [remainSec, setRemainSec] = useState(phaseSeconds);

  // ✅ phaseSeconds가 바뀌면 remainSec도 즉시 동기화(리셋)
  useEffect(() => {
    setRemainSec(phaseSeconds);
  }, [phaseSeconds]);

  const handleSelectUser = useCallback(
    (pOrId) => {
      const identity =
        typeof pOrId === "string"
          ? pOrId
          : String(pOrId?.identity ?? pOrId?.id ?? "").trim();

      if (!identity) return;

      const targetId = identityToUserId(identity);
      if (!targetId) return;

      setSelectedUserId(targetId);

      if (String(targetId) === String(myUserId || "")) return;
      // 이미 처형을 사용했으면 모달 열지 않음
      if (roleType === "PIRATE" && !hasPirateUsed) setIsPirateOpen(true);
    },
    [identityToUserId, myUserId, roleType, hasPirateUsed],
  );

  // ✅ 상단 정보: Stage 크게, 방 이름 작게
  const stageTitle = "MORNING";
  const roomTitle = String(roomInfo?.title ?? "ROOM").trim() || "ROOM";
  const currentUsers = Number(roomInfo?.currentUsers ?? userList?.length ?? 0);
  const maxUsers = Number(roomInfo?.maxUsers ?? 6);

  // ✅ 10초 남으면 안내 오버레이
  const showAiSoon = remainSec > 0 && remainSec <= 10;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Noto+Sans+KR:wght@400;700&family=Share+Tech+Mono&display=swap');

        /* ✅✅✅ 바깥 래퍼: 10px 여백 + 화면 꽉 채우기 */
        .morning-stage-viewport {
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;
          padding: 10px;
          overflow: visible;
        }

        .morning-terminal-root {
          /* ✅ Morning(밝은 화이트 + 노랑/주황) 토큰 */
          --color-primary: #ff9f1c;
          --color-primary-neon: #ffd166;
          --color-primary-dim: rgba(255, 159, 28, 0.18);
          --color-primary-dark: #ff6f00;

          --color-bg: rgba(246, 247, 255, 0.3);
          --color-bg-soft: rgba(255, 209, 102, 0.18);
          --color-panel: rgba(255, 255, 255, 0);

          --scanline-effect: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 3px,
            rgba(255, 159, 28, 0.06) 4px,
            rgba(0, 0, 0, 0.03) 5px
          );

          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0;
          box-sizing: border-box;

          background-color: var(--color-bg);
          background-image:
            radial-gradient(circle at center, var(--color-bg-soft) 0%, var(--color-bg) 70%),
            url('https://www.transparenttextures.com/patterns/paper-fibers.png');

          color: #2a2a2a;
          font-family: 'Noto Sans KR', sans-serif;

          /* ✅ 전체 굵기 강화 */
          font-weight: 700;
          -webkit-font-smoothing: antialiased;
          text-rendering: geometricPrecision;

          display: flex;
          justify-content: center;
          align-items: center;

          overflow: visible;
          position: relative; /* ✅ 오버레이/커서 기준 */
        }

        .morning-terminal-root .font-ui { font-weight: 700; }

        .morning-terminal-console {
          width: 100%;
          height: 100%;

          background: var(--color-panel);
          border: 4px solid rgba(255, 159, 28, 0.35);
          border-image: linear-gradient(
            to bottom right,
            rgba(255, 209, 102, 0.70),
            rgba(255, 255, 255, 0.95),
            rgba(255, 159, 28, 0.65)
          ) 1;

          box-shadow:
            inset 0 0 40px rgba(0,0,0,0.06),
            0 18px 40px rgba(0,0,0,0.10),
            0 0 26px rgba(255, 159, 28, 0.10);

          display: flex;
          flex-direction: column;
          padding: 20px;
          position: relative;
          border-radius: 0;
          box-sizing: border-box;
          overflow: visible;
        }

        .morning-terminal-console::before,
        .morning-terminal-console::after {
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;

          background: rgba(255, 255, 255, 0.9);
          border: 2px solid rgba(255, 159, 28, 0.35);
          border-radius: 0;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.12);
        }
        .morning-terminal-console::before { top: 10px; left: 10px; }
        .morning-terminal-console::after  { top: 10px; right: 10px; }

        .morning-top-status-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 15px;
          border-bottom: 2px solid rgba(255, 159, 28, 0.22);
          margin-bottom: 20px;
          gap: 16px;
          min-width: 0;
        }

        .morning-ship-info { min-width: 0; }

        .morning-ship-info h1 {
          font-family: 'Orbitron', sans-serif;
          font-size: 2.1rem;
          margin: 0;
          letter-spacing: 1.6px;
          line-height: 1.1;
          font-weight: 800;

          color: #1b1b1b;
          text-shadow:
            0 1px 0 rgba(255, 255, 255, 0.55),
            0 2px 10px rgba(0, 0, 0, 0.10),
            0 0 14px rgba(255, 159, 28, 0.80),
            0 0 28px rgba(255, 209, 102, 0.26),
            0 0 46px rgba(255, 111, 0, 0.18);

          white-space: nowrap;
          overflow: visible;
          text-overflow: ellipsis;
          max-width: 100%;
        }

        .morning-ship-sub {
          font-size: 0.9rem;
          margin-top: 6px;
          color: rgba(35, 35, 35, 0.75);
          font-family: 'Share Tech Mono', monospace;
          font-weight: 700;

          white-space: nowrap;
          overflow: visible;
          text-overflow: ellipsis;
          max-width: 100%;
        }

        .morning-system-readout {
          text-align: right;
          font-size: 0.85rem;
          font-family: 'Share Tech Mono', monospace;
          color: rgba(40, 40, 40, 0.75);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 420px;
          align-items: flex-end;
          font-weight: 700;
          flex-shrink: 0;
        }

        .morning-top-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
          align-items: center;
        }

        .morning-mini-btn {
          padding: 10px 12px;
          background: linear-gradient(
            to bottom,
            rgba(255, 209, 102, 0.55),
            rgba(255, 255, 255, 0.86)
          );
          border: 2px solid rgba(255, 159, 28, 0.55);
          color: rgba(25, 25, 25, 0.92);
          font-family: 'Orbitron', sans-serif;
          font-size: 0.9rem;
          font-weight: 800;

          cursor: pointer;
          border-bottom: 4px solid rgba(0,0,0,0.22);
          box-shadow:
            0 8px 16px rgba(0,0,0,0.12),
            0 0 18px rgba(255, 159, 28, 0.12);
          transition: 0.1s;
          border-radius: 0;
          white-space: nowrap;
          user-select: none;
        }
        .morning-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow:
            0 3px 8px rgba(0,0,0,0.12),
            0 0 10px rgba(255, 159, 28, 0.10);
        }

        .morning-mini-btn.disabled {
          opacity: 0.55;
          cursor: not-allowed;
          transform: none !important;
          border-bottom-width: 4px !important;
        }

        .morning-main-deck {
          display: flex;
          flex: 1;
          gap: 25px;
          overflow: visible;
          min-height: 0;
          min-width: 0;
        }

        .morning-holo-screen {
          flex: 3;
          min-width: 0;
          background: rgba(255, 255, 255, 0.70);
          border: 1px solid rgba(255, 159, 28, 0.55);
          box-shadow:
            inset 0 0 28px rgba(255, 159, 28, 0.10),
            0 0 18px rgba(255, 159, 28, 0.08);
          position: relative;
          overflow: visible;
          padding: 20px;
          display: flex;
          flex-direction: column;
          min-height: 0;
          border-radius: 0;
        }

        .morning-holo-screen::after {
          content: " ";
          display: block;
          position: absolute;
          top: 0; left: 0; bottom: 0; right: 0;
          background: var(--scanline-effect);
          pointer-events: none;
          opacity: 0.35;
          z-index: 2;
        }

        .morning-holo-body {
          position: relative;
          z-index: 3;
          flex: 1;
          display: flex;
          flex-direction: column;
          min-height: 0;
          gap: 12px;
          min-width: 0;
        }

        .morning-control-deck {
          flex: 1;
          min-width: 320px;
          min-height: 0;
          overflow: visible;

          background: rgba(255, 255, 255, 0.78);
          border: 3px solid rgba(255, 159, 28, 0.30);
          box-shadow: inset 0 0 18px rgba(0,0,0,0.06);
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          border-radius: 0;
          box-sizing: border-box;
        }

        .morning-chat-wrap {
          display: flex;
          justify-content: center;
          align-items: stretch;
          flex: 1;
          min-height: 0;
          min-width: 0;
        }

        /* ✅ 중앙 오버레이(10초 경고): 캔버스 내부 absolute */
        .morning-ai-soon {
          position: absolute;
          inset: 0;
          z-index: 9998;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }

        .morning-ai-soon-box {
          padding: 25px 150px;
          border-radius: 16px;
          background: rgba(255, 255, 255, 0.72);
          border: 2px solid rgba(255, 159, 28, 0.55);
          box-shadow:
            0 18px 40px rgba(0,0,0,0.12),
            0 0 26px rgba(255, 159, 28, 0.18),
            inset 0 0 18px rgba(255, 209, 102, 0.22);
          backdrop-filter: blur(10px);
          transform: translateZ(0);
        }

        .morning-ai-soon-title {
          font-family: 'Orbitron','Noto Sans KR',sans-serif;
          font-weight: 900;
          font-size: 40px;
          letter-spacing: 0.8px;
          color: #1b1b1b;
          text-shadow:
            0 1px 0 rgba(255, 255, 255, 0.55),
            0 2px 10px rgba(0, 0, 0, 0.10),
            0 0 14px rgba(255, 159, 28, 0.80),
            0 0 28px rgba(255, 209, 102, 0.26),
            0 0 46px rgba(255, 111, 0, 0.18);
          text-align: center;
          line-height: 1.25;
          white-space: nowrap;
        }

        /* ✅ 작은 화면에서도 내부 레이아웃 붕괴 방지(캔버스 자체는 스케일로 해결) */
        @media (max-width: 1100px) {
          .morning-system-readout { min-width: 320px; }
          .morning-ai-soon-title { font-size: 18px; }
          .morning-control-deck { min-width: 280px; }
        }
      `}</style>

      {/* ✅ PIRATE 커서 유지 (처형 사용 전에만) */}
      {roleType === "PIRATE" && !hasPirateUsed && (
        <TargetCursor
          targetSelector=".cursor-target"
          spinDuration={2}
          hideDefaultCursor
          parallaxOn
          hoverDuration={0.2}
          forceEnable={true}
          disableOnTouch={false}
        />
      )}

      <div className="morning-stage-viewport">
        <div className="morning-terminal-root">
            {/* ✅ 10초 남으면 중앙 메시지 (스케일에 같이 따라감) */}
            {showAiSoon && (
              <div className="morning-ai-soon" aria-hidden="true">
                <div className="morning-ai-soon-box">
                  <div className="morning-ai-soon-title">
                    곧 AI 변론이 시작됩니다
                  </div>
                </div>
              </div>
            )}

            <div className="morning-terminal-console">
              <header className="morning-top-status-bar">
                <div className="morning-ship-info">
                  <h1>{stageTitle}</h1>
                  <div className="morning-ship-sub">
                    ROOM: {roomTitle} · USERS {currentUsers} / {maxUsers}
                  </div>
                </div>

                <div className="morning-system-readout">
                  <div className="morning-top-actions">
                    <button
                      type="button"
                      className="morning-mini-btn"
                      onClick={openRule}
                    >
                      RULE
                    </button>

                    <button
                      type="button"
                      className="morning-mini-btn"
                      onClick={openMyRole}
                      title="내 역할 보기"
                    >
                      ROLE
                    </button>

                    <div style={{ paddingLeft: 6 }}>
                      <Timer
                        initialSeconds={phaseSeconds}
                        theme="morning"
                        onTick={setRemainSec}
                      />
                    </div>
                  </div>
                </div>
              </header>

              <main className="morning-main-deck">
                <section className="morning-holo-screen">
                  <div className="morning-holo-body">
                    <VideoGrid
                      theme="morning"
                      participants={participants}
                      maxPlayers={maxUsers}
                      selectedUserId={selectedUserId}
                      onSelectUser={handleSelectUser}
                      allyAlienUserId={allyAlienUserId}
                      showRoleBadges={Boolean(isMeDead)}
                    />
                  </div>
                </section>

                <aside className="morning-control-deck">
                  <div className="morning-chat-wrap">
                    <ChatPanel
                      messages={lkMessages}
                      isOpen={true}
                      onClose={() => {}}
                      onSendMessage={sendMessageSafe}
                      currentUserId={myIdentity || "unknown"}
                      disabled={isMeDead}
                      isDead={isMeDead}
                      theme="morning"
                    />
                  </div>
                </aside>
              </main>
            </div>
          </div>

        {/* 모달 유지 */}
        <RuleModal isOpen={isRuleOpen} onClose={closeRule} theme="morning" />
        {isRoleOpen && (
          <RollModal
            roleType={roleType}
            onClose={closeMyRole}
            theme="morning"
          />
        )}

        {isPirateOpen && (
          <PirateModal
            isOpen={isPirateOpen}
            onClose={closePirate}
            targetUserId={selectedUserId}
            theme="morning"
            onKillSuccess={() => setHasPirateUsed(true)}
          />
        )}
      </div>
    </>
  );
}
