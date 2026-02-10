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

import { gameService } from "../../../api/services/game.service";
import TargetCursor from "../../../components/common/TargetCursor";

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

  const myRole = useAppStore((s) => s.myRole);

  // ✅✅✅ 핵심: role 정규화(안내창 매칭 실패 방지)
  const roleType = useMemo(() => {
    return String(myRole ?? "HUMAN")
      .trim()
      .toUpperCase();
  }, [myRole]);

  const deadUserIds = useAppStore((s) => s.deadUserIds);
  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return false;
    return (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || "unknown",
    canReceive: roleType === "ALIEN" || Boolean(isMeDead),
  });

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

  // ✅✅✅ night 진입 트리거 (안내창 3초 보장)
  const currentStage = useAppStore((s) => s.currentStage);

  const [selectedUserId, setSelectedUserId] = useState(null);

  const [securityPickedUserId, setSecurityPickedUserId] = useState(null);

  const [isRuleOpen, setIsRuleOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);

  // ✅✅✅ 인트로 안내 (3초 동안만)
  const [introVisible, setIntroVisible] = useState(true);

  useEffect(() => {
    // night 진입할 때마다 3초 안내(밝은 화면에서)
    if (currentStage !== "night") return;

    setIntroVisible(true);
    const t = setTimeout(() => setIntroVisible(false), 3000);
    return () => clearTimeout(t);
  }, [currentStage]);

  const [alienPickedIdentity, setAlienPickedIdentity] = useState(null);
  const [alienPickedUserId, setAlienPickedUserId] = useState(null);

  const [alienPickByUser, setAlienPickByUser] = useState({});

  const [hasUsedCctv, setHasUsedCctv] = useState(false);

  const [cctvTargetIdentity, setCctvTargetIdentity] = useState(null);
  const [cctvTargetUserId, setCctvTargetUserId] = useState(null);
  const [cctvResultAlien, setCctvResultAlien] = useState(null);

  useEffect(() => {
    const onAlienPick = (e) => {
      const rawTarget = String(e?.detail?.targetUserId ?? "").trim();
      if (!rawTarget) return;

      const pickerUserId = String(e?.detail?.userId ?? "").trim();
      const confirmed = Boolean(e?.detail?.confirmed ?? false);

      const uid = normalizeToUserId(rawTarget);
      const identity = normalizeToIdentity(rawTarget);

      setAlienPickedIdentity(identity || null);
      setAlienPickedUserId(uid || null);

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

  useEffect(() => {
    const onVideoView = (e) => {
      // ✅ 새 스펙 isAlien 우선, 구형 alien도 호환
      const isAlien = Boolean(
        e?.detail?.isAlien ??
        e?.detail?.alien ?? // 구형 호환
        false,
      );

      // ✅ 서버가 내려주는 targetUserId 기준으로 타일 지정
      const tid = String(e?.detail?.targetUserId ?? "").trim();

      if (tid) {
        setCctvTargetUserId(tid);
        setCctvTargetIdentity(normalizeToIdentity(tid) || tid);
      }

      setCctvResultAlien(isAlien);
    };

    window.addEventListener("VIDEO_VIEW", onVideoView);
    return () => window.removeEventListener("VIDEO_VIEW", onVideoView);
  }, [normalizeToIdentity]);

  // ✅ SYS_PICK: 서버가 확정한 대상만 파란 표시/잠금에 사용
  useEffect(() => {
    const onSysPick = (e) => {
      const tidRaw = String(e?.detail?.targetUserId ?? "").trim();
      if (!tidRaw) return;

      const tid = normalizeToUserId(tidRaw) || tidRaw;
      setSecurityPickedUserId(String(tid));

      // (선택) UI적으로도 같은 타일을 "선택"으로 맞추고 싶으면 유지
      // 하지만 "클릭으로 바뀌면 안됨" 요구가 있으니 SUB로만 맞춰주는 건 OK
      setSelectedUserId(String(tid));
    };

    window.addEventListener("SYS_PICK", onSysPick);
    return () => window.removeEventListener("SYS_PICK", onSysPick);
  }, [normalizeToUserId]);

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

  // ✅✅✅ (추가) 타이머 남은 초 추적 (오버레이 표시용)
  const [remainSec, setRemainSec] = useState(phaseSeconds);

  useEffect(() => {
    setRemainSec(phaseSeconds);
  }, [phaseSeconds]);

  // ✅✅✅ (추가) 10초 남으면 안내 오버레이
  const showNightEndSoon = remainSec > 0 && remainSec <= 10;

  // ✅✅✅ 역할별 안내 텍스트
  const roleOverlayConfig = useMemo(
    () => ({
      HUMAN: {
        text: "곧 밤이 찾아옵니다.",
        borderColor: "border-purple-300",
        shadow: "shadow-[0_0_44px_rgba(168,85,247,0.35)]",
      },
      PIRATE: {
        text: "곧 밤이 찾아옵니다.",
        borderColor: "border-purple-300",
        shadow: "shadow-[0_0_44px_rgba(168,85,247,0.35)]",
      },
      ALIEN: {
        text: [
          "잡아먹을 사람을 고르세요",
          "(카메라는 외계인끼리만 볼 수 있습니다.)",
        ],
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

  const overlayRoleKey = useMemo(() => {
    if (isMeDead) return "HUMAN";
    return roleType;
  }, [isMeDead, roleType]);

  const overlay = roleOverlayConfig[overlayRoleKey] ?? {
    text: "곧 밤이 찾아옵니다.",
    borderColor: "border-purple-300",
    shadow: "shadow-[0_0_44px_rgba(168,85,247,0.35)]",
  };

  const isInteractionLocked = useMemo(() => {
    if (isMeDead) return true;
    if (roleType === "VIDEO_ENGINEER" && hasUsedCctv) return true;
    return false;
  }, [isMeDead, roleType, hasUsedCctv]);

  const isInteractionLockedFinal = useMemo(() => {
    if (isInteractionLocked) return true;
    if (roleType === "SYSTEM_ENGINEER" && Boolean(securityPickedUserId))
      return true;
    return false;
  }, [isInteractionLocked, roleType, securityPickedUserId]);

  const shouldEnableTargetCursor = useMemo(() => {
    if (isInteractionLockedFinal) return false;

    // ✅ 인트로 3초 동안은 커서도 굳이 안 켜는 게 UX 깔끔함
    if (introVisible) return false;

    return ["ALIEN", "SYSTEM_ENGINEER", "VIDEO_ENGINEER"].includes(roleType);
  }, [roleType, isInteractionLockedFinal, introVisible]);

  const handleSelectUser = useCallback(
    (pOrId) => {
      // ✅ 인트로 동안은 상호작용 잠깐 막기(원하는 흐름에 맞게)
      if (introVisible) return;
      if (isInteractionLockedFinal) return;

      const clickedIdentity =
        typeof pOrId === "string"
          ? String(pOrId).trim()
          : String(pOrId?.identity ?? pOrId?.id ?? "").trim();

      if (!clickedIdentity) return;

      const targetUserId = normalizeToUserId(clickedIdentity);
      if (!targetUserId) return;

      // setSelectedUserId(targetUserId);

      const isSelf = String(targetUserId) === String(myUserId || "");
      const blockSelfPick =
        isSelf && !["ALIEN", "SYSTEM_ENGINEER"].includes(roleType);

      if (blockSelfPick) return;

      const rid = String(roomId ?? "").trim();
      if (!rid) return;

      if (roleType === "ALIEN") {
        setSelectedUserId(targetUserId);
        gameService.alienKill(rid, targetUserId);
        return;
      }

      if (roleType === "SYSTEM_ENGINEER") {
        gameService.securityPick(rid, targetUserId);
        return;
      }

      if (roleType === "VIDEO_ENGINEER") {
        setSelectedUserId(targetUserId);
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
      introVisible,
      isInteractionLockedFinal,
      normalizeToUserId,
      normalizeToIdentity,
      myUserId,
      roomId,
      roleType,
    ],
  );

  const securityTargetUserId = useMemo(() => {
    // if (roleType !== "SYSTEM_ENGINEER") return null;
    const v = String(securityPickedUserId ?? "").trim();
    return v || null;
  }, [securityPickedUserId]);

  const roomTitle = String(roomInfo?.title ?? "ROOM").trim();
  const currentUsers = Number(roomInfo?.currentUsers ?? 0);
  const maxUsers = Number(roomInfo?.maxUsers ?? 6);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;700&family=Noto+Sans+KR:wght@400;700&family=Share+Tech+Mono&display=swap');

        /* ===== 원본 스타일 그대로 ===== */
        .lobby-terminal-root {
          width: 100%;
          height: 100%;
          min-height: 0;
          margin: 0;
          padding: 10px;
          box-sizing: border-box;
          color: #f5e9ff;
          font-family: 'Noto Sans KR', sans-serif;
          font-weight: 700;
          display: flex;
          justify-content: center;
          align-items: center;
          overflow: hidden;
        }

        .lobby-terminal-console {
          width: 100%;
          height: 100%;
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
          overflow: hidden;
        }

        .lobby-top-status-bar {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding-bottom: 12px;
          border-bottom: 2px solid rgba(168, 85, 247, 0.22);
          margin-bottom: 16px;
          gap: 16px;
          position: relative;
          z-index: 10;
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
          position: relative;
          z-index: 10;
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

        /* ✅✅✅ (추가) 중앙 오버레이(10초 경고) */
        .night-end-soon {
          position: fixed;
          inset: 0;
          z-index: 9998;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          transform: translate(-13.5%, 2.5%);
        }
        .night-end-soon-box {
          padding: 25px 150px;
          border-radius: 16px;
          background: rgba(10, 4, 20, 0.62);
          border: 2px solid rgba(168, 85, 247, 0.55);
          box-shadow:
            0 18px 40px rgba(0,0,0,0.55),
            0 0 26px rgba(168,85,247,0.25),
            inset 0 0 18px rgba(76,29,149,0.25);
          backdrop-filter: blur(10px);
          position: relative;
          overflow: hidden;
        }
        .night-end-soon-box::after {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 3px,
            rgba(168, 85, 247, 0.08) 4px,
            rgba(0, 0, 0, 0.04) 5px
          );
          pointer-events: none;
          opacity: 0.35;
        }
        .night-end-soon-title {
          position: relative;
          z-index: 2;
          font-family: 'Orbitron','Noto Sans KR',sans-serif;
          font-weight: 900;
          font-size: 40px;
          letter-spacing: 0.8px;
          color: #f5e9ff;
          text-shadow:
            0 0 12px rgba(168, 85, 247, 0.90),
            0 0 32px rgba(76, 29, 149, 0.60);
          text-align: center;
          white-space: nowrap;
          line-height: 1.25;
        }
        @media (max-width: 1100px) {
          .lobby-system-readout { min-width: 320px; }
          .lobby-main-deck { flex-direction: column; }
          .lobby-control-deck { min-width: unset; }
          .night-end-soon-title { font-size: 18px; }
          .night-end-soon-box { padding: 18px 46px; }
        }
      `}</style>

      {showNightEndSoon && (
        <div className="night-end-soon" aria-hidden="true">
          <div className="night-end-soon-box">
            <div className="night-end-soon-title">곧 밤이 종료됩니다.</div>
          </div>
        </div>
      )}

      <div className="lobby-terminal-root">
        <div className="lobby-terminal-console">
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
                  RULE
                </button>
                <button
                  type="button"
                  className="lobby-mini-btn"
                  onClick={openMyRole}
                >
                  ROLE
                </button>

                <div style={{ paddingLeft: 6 }}>
                  <Timer
                    initialSeconds={phaseSeconds}
                    theme="night"
                    onTick={setRemainSec}
                  />
                </div>
              </div>
            </div>
          </header>

          <main className="lobby-main-deck">
            <section className="lobby-holo-screen">
              <div className="lobby-holo-body">
                <div className="night-video-wrap">
                  {/* ✅ 3초 동안만 안내창 */}
                  {introVisible && (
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
                        style={{ borderRadius: 0, textAlign: "center" }}
                      >
                        {Array.isArray(overlay.text) ? (
                          <>
                            <div style={{ lineHeight: 1.2 }}>
                              {overlay.text[0]}
                            </div>
                            <div
                              style={{
                                marginTop: 6,
                                fontSize: 14,
                                fontWeight: 800,
                                opacity: 0.92,
                                letterSpacing: 0.2,
                                lineHeight: 1.2,
                              }}
                            >
                              {overlay.text[1]}
                            </div>
                          </>
                        ) : (
                          overlay.text
                        )}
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
                    showRoleBadges={Boolean(isMeDead)}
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
                  disabled={isMeDead || roleType !== "ALIEN"}
                  theme="night"
                />
              </div>
            </aside>
          </main>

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
