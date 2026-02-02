// src/pages/Lobby/stages/MorningStage.jsx
import { useCallback, useMemo, useState } from "react";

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

  const openRule = useCallback(() => setIsRuleOpen(true), []);
  const closeRule = useCallback(() => setIsRuleOpen(false), []);
  const openMyRole = useCallback(() => setIsRoleOpen(true), []);
  const closeMyRole = useCallback(() => setIsRoleOpen(false), []);
  const closePirate = useCallback(() => setIsPirateOpen(false), []);

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);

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
      if (roleType === "PIRATE") setIsPirateOpen(true);
    },
    [identityToUserId, myUserId, roleType],
  );

  // ✅ 상단 정보: Stage 크게, 방 이름 작게
  const stageTitle = "MORNING";
  const roomTitle = String(roomInfo?.title ?? "ROOM").trim() || "ROOM";
  const currentUsers = Number(roomInfo?.currentUsers ?? userList?.length ?? 0);
  const maxUsers = Number(roomInfo?.maxUsers ?? 6);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Noto+Sans+KR:wght@400;700&family=Share+Tech+Mono&display=swap');

        .morning-terminal-root {
          --color-primary: #00a3ff;
          --color-primary-neon: #38c7ff;
          --color-primary-dim: rgba(0, 163, 255, 0.18);
          --color-primary-dark: #0070b8;

          --color-bg-dark: #03060b;
          --color-panel-metal: #0a111a;

          --scanline-effect: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 2px,
            rgba(0, 0, 0, 0.25) 3px,
            rgba(0, 0, 0, 0.35) 4px
          );

          width: 100%;
          height: 100vh;
          margin: 0;
          padding: 0;
          background-color: var(--color-bg-dark);
          background-image:
            radial-gradient(circle at center, rgba(0, 120, 255, 0.18) 0%, var(--color-bg-dark) 78%),
            url('https://www.transparenttextures.com/patterns/stardust.png');
          color: var(--color-primary);
          font-family: 'Noto Sans KR', sans-serif;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
        }

        .morning-terminal-console {
          width: 95%;
          max-width: 1400px;
          height: 90vh;
          background: var(--color-panel-metal);
          border: 4px solid rgba(40, 120, 180, 0.35);
          border-image: linear-gradient(to bottom right, rgba(80,160,220,0.55), rgba(0,0,0,0.9), rgba(80,160,220,0.55)) 1;
          box-shadow: inset 0 0 50px rgba(0,0,0,0.85), 0 0 30px rgba(0, 163, 255, 0.12);
          display: flex;
          flex-direction: column;
          padding: 20px;
          position: relative;
          border-radius: 0;
        }

        .morning-terminal-console::before,
        .morning-terminal-console::after {
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;
          background: rgba(0, 30, 60, 0.9);
          border: 2px solid rgba(80,160,220,0.35);
          border-radius: 0;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.8);
        }
        .morning-terminal-console::before { top: 10px; left: 10px; }
        .morning-terminal-console::after  { top: 10px; right: 10px; }

        .morning-top-status-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 15px;
          border-bottom: 2px solid var(--color-primary-dim);
          margin-bottom: 20px;
          gap: 16px;
        }

        .morning-ship-info h1 {
          font-family: 'Orbitron', sans-serif;
          font-size: 2.1rem;
          margin: 0;
          text-shadow: 0 0 16px var(--color-primary);
          letter-spacing: 1.6px;
          color: var(--color-primary-neon);
          line-height: 1.1;
        }

        .morning-ship-sub {
          font-size: 0.9rem;
          opacity: 0.8;
          margin-top: 6px;
          color: rgba(235,245,255,0.72);
          font-family: 'Share Tech Mono', monospace;
        }

        .morning-system-readout {
          text-align: right;
          font-size: 0.85rem;
          font-family: 'Share Tech Mono', monospace;
          color: rgba(120, 200, 255, 0.8);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 420px;
          align-items: flex-end;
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
          background: linear-gradient(to bottom, rgba(10, 45, 70, 0.9), rgba(0, 10, 18, 0.95));
          border: 2px solid rgba(80,160,220,0.45);
          color: rgba(235, 250, 255, 0.92);
          font-family: 'Orbitron', sans-serif;
          font-size: 0.9rem;
          cursor: pointer;
          border-bottom: 4px solid rgba(0,0,0,0.9);
          box-shadow: 0 5px 10px rgba(0,0,0,0.55), 0 0 12px rgba(0, 163, 255, 0.12);
          transition: 0.1s;
          border-radius: 0;
          white-space: nowrap;
          user-select: none;
        }
        .morning-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.55), 0 0 8px rgba(0, 163, 255, 0.10);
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
          overflow: hidden;
          min-height: 0;
        }

        .morning-holo-screen {
          flex: 3;
          background: rgba(0, 20, 40, 0.55);
          border: 1px solid rgba(0, 163, 255, 0.55);
          box-shadow: inset 0 0 30px rgba(0, 163, 255, 0.18), 0 0 20px rgba(0, 163, 255, 0.08);
          position: relative;
          overflow: hidden;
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
          opacity: 0.28;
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
        }

        .morning-control-deck {
          flex: 1;
          background: rgba(0, 10, 18, 0.9);
          border: 3px solid rgba(40, 120, 180, 0.35);
          box-shadow: inset 0 0 20px rgba(0,0,0,0.6);
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          min-width: 320px;
          min-height: 0;
          border-radius: 0;
        }

        .morning-chat-wrap {
          display: flex;
          justify-content: center;
          align-items: stretch;
          flex: 1;
          min-height: 0;
        }

        @media (max-width: 1100px) {
          .morning-system-readout { min-width: 320px; }
          .morning-main-deck { flex-direction: column; }
          .morning-control-deck { min-width: unset; }
        }
      `}</style>

      {/* ✅ PIRATE 커서 유지 */}
      {roleType === "PIRATE" && (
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

      <div className="morning-terminal-root">
        <div className="morning-terminal-console">
          {/* ===== 상단: Stage(크게) + 방 이름(작게) + 버튼/타이머 ===== */}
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
                  📜 RULE
                </button>

                <button
                  type="button"
                  className={`morning-mini-btn ${isMeDead ? "disabled" : ""}`}
                  onClick={() => {
                    if (isMeDead) return;
                    openMyRole();
                  }}
                  disabled={isMeDead}
                  title={
                    isMeDead
                      ? "사망자는 역할 확인을 할 수 없습니다."
                      : "내 역할 보기"
                  }
                >
                  🎭 ROLE
                </button>

                <div style={{ paddingLeft: 6 }}>
                  <Timer initialSeconds={phaseSeconds} theme="morning" />
                </div>
              </div>
            </div>
          </header>

          {/* ===== 메인 좌/우 패널 ===== */}
          <main className="morning-main-deck">
            {/* 좌측: 비디오 그리드 */}
            <section className="morning-holo-screen">
              <div className="morning-holo-body">
                <VideoGrid
                  theme="morning"
                  participants={participants}
                  maxPlayers={maxUsers}
                  selectedUserId={selectedUserId}
                  onSelectUser={handleSelectUser}
                  allyAlienUserId={allyAlienUserId}
                />
              </div>
            </section>

            {/* 우측: 채팅만 */}
            <aside className="morning-control-deck">
              <div className="morning-chat-wrap">
                <ChatPanel
                  messages={lkMessages}
                  isOpen={true}
                  onClose={() => {}}
                  onSendMessage={sendMessageSafe}
                  currentUserId={myIdentity || "unknown"}
                  disabled={isMeDead}
                  theme="morning"
                />
              </div>
            </aside>
          </main>
        </div>
      </div>

      {/* 모달 유지 */}
      <RuleModal isOpen={isRuleOpen} onClose={closeRule} />
      {isRoleOpen && <RollModal roleType={roleType} onClose={closeMyRole} />}

      {isPirateOpen && (
        <PirateModal
          isOpen={isPirateOpen}
          onClose={closePirate}
          targetUserId={selectedUserId}
        />
      )}
    </>
  );
}
