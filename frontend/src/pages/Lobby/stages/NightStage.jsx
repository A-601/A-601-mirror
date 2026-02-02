// src/pages/Lobby/stages/NightStage.jsx
import { useCallback, useEffect, useMemo, useState } from "react";

import RollModal from "../../../components/InGame/roll";
import Timer from "../../../components/InGame/Timer";
import RuleModal from "../../../components/modal/ruleModal";

import ChatPanel from "../../../components/Lobby/ChatPanel";
import VideoGrid from "../../../components/Lobby/VideoGrid";

import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";
import { useAppStore, useRoomStore } from "../../../store";

import TargetCursor from "../../../components/common/TargetCursor";

import { gameService } from "../../../api/services/game.service";

export default function NightStage() {
  const { participants, myUserId, roomInfo } = useParticipants();
  const userList = useAppStore((s) => s.userList);

  const { userIdToIdentity, normalizeToUserId, normalizeToIdentity } =
    useIdentityMapper(userList);

  const myIdentity = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return "";
    return String(userIdToIdentity(me) || "").trim();
  }, [myUserId, userIdToIdentity]);

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
  });

  const deadUserIds = useAppStore((s) => s.deadUserIds);
  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return false;
    return (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

  const sendMessageSafe = useCallback(
    (...args) => {
      if (isMeDead) return false;
      return sendMessage?.(...args);
    },
    [isMeDead, sendMessage],
  );

  const roomIdFromStore = useRoomStore((s) => s.roomId);
  const roomId = useMemo(() => {
    const a = String(roomIdFromStore ?? "").trim();
    if (a) return a;
    const b = String(roomInfo?.roomId ?? "").trim();
    return b || "";
  }, [roomIdFromStore, roomInfo?.roomId]);

  const myRole = useAppStore((s) => s.myRole);
  const roleType = useMemo(() => myRole ?? "HUMAN", [myRole]);

  const [selectedUserId, setSelectedUserId] = useState(null);

  const [isRuleOpen, setIsRuleOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);

  const [isOverlayVisible, setIsOverlayVisible] = useState(true);

  // (기존 유지: 단일 하이라이트 호환)
  const [alienPickedIdentity, setAlienPickedIdentity] = useState(null);
  const [alienPickedUserId, setAlienPickedUserId] = useState(null);

  // ✅✅ 추가: 외계인 2명 이상 대응 (누른 외계인 userId별 pick 상태 저장)
  // { [pickerUserId]: { targetUserId, confirmed } }
  const [alienPickByUser, setAlienPickByUser] = useState({});

  // ✅ VIDEO_ENGINEER: 1회 사용 잠금 (성공 후에만 true)
  const [hasUsedCctv, setHasUsedCctv] = useState(false);

  const [cctvTargetIdentity, setCctvTargetIdentity] = useState(null);
  const [cctvTargetUserId, setCctvTargetUserId] = useState(null);
  const [cctvResultAlien, setCctvResultAlien] = useState(null);

  // ✅ ALIEN_PICK 수신 (confirmed=false도 반영)
  useEffect(() => {
    const onAlienPick = (e) => {
      const rawTarget = String(e?.detail?.targetUserId ?? "").trim();
      if (!rawTarget) return;

      const pickerUserId = String(e?.detail?.userId ?? "").trim(); // ✅ 누른 외계인
      const confirmed = Boolean(e?.detail?.confirmed ?? false);

      const uid = normalizeToUserId(rawTarget);
      const identity = normalizeToIdentity(rawTarget);

      // (기존 호환 유지) 마지막으로 들어온 pick을 단일 값으로도 저장
      setAlienPickedIdentity(identity || null);
      setAlienPickedUserId(uid || null);

      // ✅✅ 핵심: 외계인별 선택 상태 저장
      if (pickerUserId) {
        const targetUserId =
          String(uid || "").trim() || String(rawTarget).trim();
        if (!targetUserId) return;

        setAlienPickByUser((prev) => ({
          ...(prev || {}),
          [pickerUserId]: { targetUserId, confirmed },
        }));
      }
    };

    window.addEventListener("ALIEN_PICK", onAlienPick);
    return () => window.removeEventListener("ALIEN_PICK", onAlienPick);
  }, [normalizeToUserId, normalizeToIdentity]);

  // ✅ “타겟별” pending/confirmed 집계 맵
  // { [targetUserId]: { hasPending, hasConfirmed } }
  const alienPickStatusByTargetUserId = useMemo(() => {
    const out = {};
    Object.values(alienPickByUser || {}).forEach((pick) => {
      const tid = String(pick?.targetUserId ?? "").trim();
      if (!tid) return;

      if (!out[tid]) out[tid] = { hasPending: false, hasConfirmed: false };
      if (pick.confirmed) out[tid].hasConfirmed = true;
      else out[tid].hasPending = true;
    });
    return out;
  }, [alienPickByUser]);

  // ✅ VIDEO_VIEW 수신
  useEffect(() => {
    const onVideoView = (e) => {
      const alien = Boolean(e?.detail?.alien ?? false);
      const tid = String(e?.detail?.targetUserId ?? "").trim();

      if (tid) {
        setCctvTargetUserId(tid);
        setCctvTargetIdentity(normalizeToIdentity(tid) || tid);
      }
      setCctvResultAlien(alien);
    };

    window.addEventListener("VIDEO_VIEW", onVideoView);
    return () => window.removeEventListener("VIDEO_VIEW", onVideoView);
  }, [normalizeToIdentity]);

  // ✅ ACTION_FAILED로 CCTV 사용 잠금 동기화
  useEffect(() => {
    const onFailed = (e) => {
      const msg = String(e?.detail?.message ?? "").trim();
      if (!msg) return;

      if (msg.includes("CCTV") || msg.includes("이미")) {
        setHasUsedCctv(true);
      }
    };

    window.addEventListener("ACTION_FAILED", onFailed);
    return () => window.removeEventListener("ACTION_FAILED", onFailed);
  }, []);

  useEffect(() => {
    if (roleType !== "VIDEO_ENGINEER") setHasUsedCctv(false);
  }, [roleType]);

  const openRule = useCallback(() => setIsRuleOpen(true), []);
  const closeRule = useCallback(() => setIsRuleOpen(false), []);
  const openMyRole = useCallback(() => setIsRoleOpen(true), []);
  const closeMyRole = useCallback(() => setIsRoleOpen(false), []);

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);

  const roleOverlayConfig = useMemo(
    () => ({
      ALIEN: {
        text: "잡아먹을 사람을 고르세요",
        borderColor: "border-purple-500",
        shadow: "shadow-[0_0_44px_rgba(168,85,247,0.55)]",
      },
      SYSTEM_ENGINEER: {
        text: "살릴 사람을 고르세요 (선택 취소 불가)",
        borderColor: "border-indigo-400",
        shadow: "shadow-[0_0_44px_rgba(99,102,241,0.45)]",
      },
      VIDEO_ENGINEER: {
        text: "의심되는 사람을 고르세요 (선택 취소 불가)",
        borderColor: "border-indigo-400",
        shadow: "shadow-[0_0_44px_rgba(99,102,241,0.45)]",
      },
    }),
    [],
  );

  const overlay = roleOverlayConfig[roleType] ?? null;

  useEffect(() => {
    if (!overlay) {
      setIsOverlayVisible(false);
      return;
    }
    setIsOverlayVisible(true);
    const t = setTimeout(() => setIsOverlayVisible(false), 5000);
    return () => clearTimeout(t);
  }, [overlay, roleType]);

  const isInteractionLocked = useMemo(() => {
    if (isMeDead) return true;
    if (roleType === "VIDEO_ENGINEER" && hasUsedCctv) return true;
    return false;
  }, [isMeDead, roleType, hasUsedCctv]);

  const isInteractionLockedFinal = useMemo(() => {
    if (isInteractionLocked) return true;
    if (roleType === "SYSTEM_ENGINEER" && Boolean(selectedUserId)) return true;
    return false;
  }, [isInteractionLocked, roleType, selectedUserId]);

  const shouldEnableTargetCursor = useMemo(() => {
    if (isInteractionLockedFinal) return false;
    return ["ALIEN", "SYSTEM_ENGINEER", "VIDEO_ENGINEER"].includes(roleType);
  }, [roleType, isInteractionLockedFinal]);

  const handleSelectUser = useCallback(
    (pOrId) => {
      if (isInteractionLockedFinal) return;

      const clickedIdentity =
        typeof pOrId === "string"
          ? String(pOrId).trim()
          : String(pOrId?.identity ?? pOrId?.id ?? "").trim();

      if (!clickedIdentity) return;

      const targetUserId = normalizeToUserId(clickedIdentity);
      if (!targetUserId) return;

      setSelectedUserId(targetUserId);

      if (String(targetUserId) === String(myUserId || "")) return;

      const rid = String(roomId ?? "").trim();
      if (!rid) return;

      if (roleType === "ALIEN") {
        gameService.alienKill(rid, targetUserId);
        return;
      }

      if (roleType === "SYSTEM_ENGINEER") {
        gameService.securityPick(rid, targetUserId);
        return;
      }

      if (roleType === "VIDEO_ENGINEER") {
        const targetIdentity =
          normalizeToIdentity(targetUserId) || clickedIdentity;

        setCctvTargetIdentity(String(targetIdentity));
        setCctvTargetUserId(String(targetUserId));
        setCctvResultAlien(null);

        const ok = gameService.cctvPick(rid, targetUserId);
        if (ok) setHasUsedCctv(true);
        return;
      }
    },
    [
      isInteractionLockedFinal,
      normalizeToUserId,
      normalizeToIdentity,
      myUserId,
      roomId,
      roleType,
    ],
  );

  const securityTargetUserId = useMemo(() => {
    if (roleType !== "SYSTEM_ENGINEER") return null;
    const v = String(selectedUserId ?? "").trim();
    return v || null;
  }, [roleType, selectedUserId]);

  const roomTitle = String(roomInfo?.title ?? "ROOM").trim();
  const currentUsers = Number(roomInfo?.currentUsers ?? 0);
  const maxUsers = Number(roomInfo?.maxUsers ?? 6);

  return (
    <>
      {/* ✅ Deep Purple Horror Theme */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Noto+Sans+KR:wght@400;700&family=Share+Tech+Mono&display=swap');

        .lobby-terminal-root {
          /* 🌌 Night: Deep Purple Horror Tokens */
          --color-primary: #a855f7;              /* neon violet */
          --color-primary-dim: rgba(168, 85, 247, 0.25);
          --color-primary-dark: #6b21a8;         /* deep purple */

          --color-neon-white: #f5e9ff;

          --color-bg-dark: #05010a;              /* almost black */
          --color-panel-metal: #0b0614;          /* deep purple metal */

          --scanline-effect: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 2px,
            rgba(40, 10, 80, 0.25) 3px,
            rgba(10, 0, 20, 0.45) 4px
          );

          width: 100%;
          height: 100vh;
          margin: 0;
          padding: 0;

          background-color: var(--color-bg-dark);
          background-image:
            radial-gradient(circle at center, rgba(120, 40, 180, 0.15) 0%, rgba(5, 1, 10, 0.95) 70%),
            url('https://www.transparenttextures.com/patterns/stardust.png');

          color: var(--color-neon-white);
          font-family: 'Noto Sans KR', sans-serif;
          font-weight: 700;

          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
        }

        .lobby-terminal-console {
          width: 95%;
          max-width: 1400px;
          height: 90vh;

          background: linear-gradient(135deg, #0b0614, #05010a);

          border: 4px solid rgba(168, 85, 247, 0.35);
          border-image: linear-gradient(to bottom right, #c084fc, #4c1d95, #2e1065) 1;

          box-shadow:
            inset 0 0 60px rgba(0,0,0,0.9),
            0 0 40px rgba(168, 85, 247, 0.18);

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

          background: #0a0414;
          border: 2px solid rgba(168, 85, 247, 0.35);
          border-radius: 50%;

          box-shadow:
            inset 2px 2px 6px rgba(0,0,0,0.9),
            0 0 12px rgba(168, 85, 247, 0.18);
        }
        .lobby-terminal-console::before { top: 10px; left: 10px; }
        .lobby-terminal-console::after  { top: 10px; right: 10px; }

        .lobby-top-status-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding-bottom: 12px;
          border-bottom: 2px solid rgba(168, 85, 247, 0.22);
          margin-bottom: 16px;
          gap: 16px;
        }

        .lobby-ship-info .stage-title {
          font-family: 'Orbitron', sans-serif;
          font-size: 1.9rem;
          margin: 0;
          letter-spacing: 1.8px;
          line-height: 1.05;

          color: #e9d5ff;
          text-shadow:
            0 0 12px rgba(168, 85, 247, 0.9),
            0 0 32px rgba(76, 29, 149, 0.6);
        }

        .lobby-ship-info .room-mini {
          margin-top: 6px;
          font-family: 'Share Tech Mono', monospace;
          font-size: 0.85rem;
          opacity: 0.78;
          letter-spacing: 0.6px;
          color: rgba(245, 233, 255, 0.85);
        }

        .lobby-system-readout {
          text-align: right;
          font-size: 0.85rem;
          font-family: 'Share Tech Mono', monospace;
          color: rgba(233, 213, 255, 0.72);
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 420px;
          align-items: flex-end;
        }

        .lobby-top-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
          align-items: center;
        }

        .lobby-mini-btn {
          padding: 10px 12px;

          background: linear-gradient(to bottom, #2e1065, #14031f);
          border: 2px solid rgba(168, 85, 247, 0.45);
          color: #f3e8ff;

          font-family: 'Orbitron', sans-serif;
          font-size: 0.9rem;
          font-weight: 800;

          cursor: pointer;
          border-bottom: 4px solid #000;

          box-shadow:
            0 6px 16px rgba(0,0,0,0.8),
            0 0 18px rgba(168, 85, 247, 0.25);

          transition: 0.12s;
          white-space: nowrap;
        }
        .lobby-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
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

          background: rgba(20, 5, 35, 0.85);
          border: 1px solid rgba(168, 85, 247, 0.55);

          box-shadow:
            inset 0 0 40px rgba(0,0,0,0.8),
            0 0 25px rgba(168, 85, 247, 0.18);

          position: relative;
          overflow: hidden;
          padding: 20px;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }

        .lobby-holo-screen::after {
          content: " ";
          display: block;
          position: absolute;
          top: 0; left: 0; bottom: 0; right: 0;
          background: var(--scanline-effect);
          pointer-events: none;
          opacity: 0.32;
          z-index: 2;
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

          background: rgba(10, 4, 20, 0.92);
          border: 3px solid rgba(168, 85, 247, 0.22);

          box-shadow:
            inset 0 0 28px rgba(0,0,0,0.75),
            0 0 18px rgba(168, 85, 247, 0.08);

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

        /* ✅✅ 핵심 패치: VideoGrid가 "전체 높이"를 기준으로 그리드 row를 계산하도록 높이/최소높이 고정 */
        .night-video-wrap {
          position: relative;
          width: 100%;
          height: 100%;
          min-height: 0;
          flex: 1;
        }
        .night-video-wrap > * {
          height: 100%;
          min-height: 0;
        }

        @media (max-width: 1100px) {
          .lobby-system-readout { min-width: 320px; }
          .lobby-main-deck { flex-direction: column; }
          .lobby-control-deck { min-width: unset; }
        }
      `}</style>

      <div className="lobby-terminal-root">
        <div className="lobby-terminal-console">
          {/* ===== 상단: NIGHT + ROOM + 버튼 + Timer ===== */}
          <header className="lobby-top-status-bar">
            <div className="lobby-ship-info">
              <h1 className="stage-title">NIGHT</h1>
              <div className="room-mini">
                ROOM: {roomTitle} · USERS {currentUsers} / {maxUsers}
              </div>
            </div>

            <div className="lobby-system-readout">
              <div className="lobby-top-actions">
                <button
                  type="button"
                  className="lobby-mini-btn"
                  onClick={openRule}
                >
                  📜 RULE
                </button>
                <button
                  type="button"
                  className="lobby-mini-btn"
                  onClick={openMyRole}
                >
                  🎭 ROLE
                </button>

                {/* ✅ Night: theme="night" (Timer에서 night 지원하면 보라로 통일됨) */}
                <div style={{ paddingLeft: 6 }}>
                  <Timer initialSeconds={phaseSeconds} theme="night" />
                </div>
              </div>
            </div>
          </header>

          {/* ===== 메인: 좌(비디오) / 우(채팅) ===== */}
          <main className="lobby-main-deck">
            <section className="lobby-holo-screen">
              <div className="lobby-holo-body">
                <div className="night-video-wrap">
                  {overlay && isOverlayVisible && (
                    <div
                      className="pointer-events-none"
                      style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 40,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transform: "translate(-8px, -40px)",
                      }}
                    >
                      <div
                        className={`
                          !px-10 !py-4 border-2
                          bg-transparent backdrop-blur-md
                          text-white text-[26px] font-bold tracking-wide
                          ${overlay.borderColor} ${overlay.shadow}
                        `}
                        style={{ borderRadius: 0 }}
                      >
                        {overlay.text}
                      </div>
                    </div>
                  )}

                  <VideoGrid
                    participants={participants}
                    maxPlayers={roomInfo.maxUsers}
                    selectedUserId={selectedUserId}
                    onSelectUser={handleSelectUser}
                    alienPickedTargetId={
                      alienPickedIdentity || alienPickedUserId || null
                    }
                    alienPickedTargetUserId={alienPickedUserId || null}
                    alienPickStatusByTargetUserId={
                      alienPickStatusByTargetUserId
                    }
                    cctvTargetId={
                      cctvTargetIdentity || cctvTargetUserId || null
                    }
                    cctvTargetUserId={cctvTargetUserId || null}
                    cctvResultAlien={cctvResultAlien}
                    disableUserInteraction={isInteractionLockedFinal}
                    securityTargetUserId={securityTargetUserId}
                    theme="night"
                  />
                </div>
              </div>
            </section>

            <aside className="lobby-control-deck">
              <div className="lobby-chat-wrap">
                <ChatPanel
                  messages={lkMessages}
                  isOpen={true}
                  onClose={() => {}}
                  onSendMessage={sendMessageSafe}
                  currentUserId={myIdentity || "unknown"}
                  disabled={isMeDead}
                  theme="night"
                />
              </div>
            </aside>
          </main>

          {/* ===== 커서(역할 인터랙션) ===== */}
          {shouldEnableTargetCursor && (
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
        </div>
      </div>

      <RuleModal isOpen={isRuleOpen} onClose={closeRule} theme="purple" />
      {isRoleOpen && (
        <RollModal roleType={roleType} onClose={closeMyRole} theme="purple" />
      )}
    </>
  );
}
