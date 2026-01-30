// src/pages/Lobby/stages/NightStage.jsx
import { MessageCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import RollModal from "../../../components/InGame/roll";
import Timer from "../../../components/InGame/Timer";
import RuleModal from "../../../components/modal/ruleModal";

import VideoChatLayout from "../../../components/common/VideoChatLayout";
import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";
import { useAppStore, useRoomStore } from "../../../store";

import TargetCursor from "../../../components/common/TargetCursor";
import ControlBtn from "../../../components/InGame/controlBtn";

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
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [isRuleOpen, setIsRuleOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);

  const [isOverlayVisible, setIsOverlayVisible] = useState(true);

  const [alienPickedIdentity, setAlienPickedIdentity] = useState(null);
  const [alienPickedUserId, setAlienPickedUserId] = useState(null);

  // ✅ VIDEO_ENGINEER: 1회 사용 잠금 (성공 후에만 true)
  const [hasUsedCctv, setHasUsedCctv] = useState(false);

  const [cctvTargetIdentity, setCctvTargetIdentity] = useState(null);
  const [cctvTargetUserId, setCctvTargetUserId] = useState(null);
  const [cctvResultAlien, setCctvResultAlien] = useState(null);

  // ✅ ALIEN_PICK 수신
  useEffect(() => {
    const onAlienPick = (e) => {
      const raw = String(e?.detail?.targetUserId ?? "").trim();
      if (!raw) return;

      const uid = normalizeToUserId(raw);
      const identity = normalizeToIdentity(raw);

      setAlienPickedIdentity(identity || null);
      setAlienPickedUserId(uid || null);
    };

    window.addEventListener("ALIEN_PICK", onAlienPick);
    return () => window.removeEventListener("ALIEN_PICK", onAlienPick);
  }, [normalizeToUserId, normalizeToIdentity]);

  // ✅ VIDEO_VIEW 수신 (service가 targetUserId까지 detail에 넣어줘야 안정)
  useEffect(() => {
    const onVideoView = (e) => {
      const alien = Boolean(e?.detail?.alien ?? false);
      const tid = String(e?.detail?.targetUserId ?? "").trim();

      // 타겟을 같이 받으면 무조건 “그 타일”에 결과를 덮을 수 있음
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

      // 서버가 "이미 CCTV를 사용했습니다" 라고 주면 프론트도 확실히 잠금
      if (msg.includes("CCTV") || msg.includes("이미")) {
        setHasUsedCctv(true);
      }
    };

    window.addEventListener("ACTION_FAILED", onFailed);
    return () => window.removeEventListener("ACTION_FAILED", onFailed);
  }, []);

  // ✅ role 바뀔 때 CCTV 사용 여부는 매 NIGHT마다 초기화하는 게 일반적이지만,
  // 여기선 role change 기준으로만 리셋(밤 진입 시점 리셋은 gameService에서 key로 막고 있음)
  useEffect(() => {
    if (roleType !== "VIDEO_ENGINEER") setHasUsedCctv(false);
  }, [roleType]);

  const toggleChat = useCallback(() => setIsChatOpen((p) => !p), []);
  const openRule = useCallback(() => setIsRuleOpen(true), []);
  const closeRule = useCallback(() => setIsRuleOpen(false), []);
  const openMyRole = useCallback(() => setIsRoleOpen(true), []);
  const closeMyRole = useCallback(() => setIsRoleOpen(false), []);

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);

  const roleOverlayConfig = useMemo(
    () => ({
      ALIEN: {
        text: "잡아먹을 사람을 고르세요",
        borderColor: "border-red-500",
        shadow: "shadow-[0_0_40px_rgba(255,0,0,0.4)]",
      },
      SYSTEM_ENGINEER: {
        text: "살릴 사람을 고르세요 (선택 취소 불가)",
        borderColor: "border-blue-500",
        shadow: "shadow-[0_0_40px_rgba(0,120,255,0.4)]",
      },
      VIDEO_ENGINEER: {
        text: "의심되는 사람을 고르세요 (선택 취소 불가)",
        borderColor: "border-blue-500",
        shadow: "shadow-[0_0_40px_rgba(0,120,255,0.4)]",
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

  // ✅ 상호작용 잠금: "죽었을 때" + "VIDEO_ENGINEER가 실제로 1회 사용 완료했을 때"만
  const isInteractionLocked = useMemo(() => {
    if (isMeDead) return true;
    if (roleType === "VIDEO_ENGINEER" && hasUsedCctv) return true;
    return false;
  }, [isMeDead, roleType, hasUsedCctv]);

  // ✅✅ 추가: SYSTEM_ENGINEER는 “선택하면” 타일 클릭 잠금(기존 잠금 로직은 보존)
  const isInteractionLockedFinal = useMemo(() => {
    if (isInteractionLocked) return true;
    if (roleType === "SYSTEM_ENGINEER" && Boolean(selectedUserId)) return true;
    return false;
  }, [isInteractionLocked, roleType, selectedUserId]);

  // ✅ TargetCursor 표시 여부도 동일 기준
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

      // ✅ SYSTEM_ENGINEER: 기존대로 호출 유지(요청은 “선택 표시 + 잠금”)
      if (roleType === "SYSTEM_ENGINEER") {
        gameService.securityPick(rid, targetUserId);
        return;
      }

      // ✅ VIDEO_ENGINEER: 성공 시에만 잠금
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

  // ✅✅ 추가: SYSTEM_ENGINEER 선택한 대상(blue glow) 표시용 userId
  const securityTargetUserId = useMemo(() => {
    if (roleType !== "SYSTEM_ENGINEER") return null;
    const v = String(selectedUserId ?? "").trim();
    return v || null;
  }, [roleType, selectedUserId]);

  const floatingControls = !isChatOpen ? (
    <div className="fixed right-6 bottom-6 z-50">
      <button
        onClick={toggleChat}
        className="cursor-target"
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "#FF0000",
          border: "none",
          boxShadow: "0 4px 12px rgba(255, 0, 0, 0.5)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "all 0.2s ease",
        }}
      >
        <MessageCircle size={24} color="#fff" />
      </button>
    </div>
  ) : null;

  return (
    <div style={{ width: "100%", minHeight: "100vh", background: "none" }}>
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

      <div className="w-full flex items-center justify-center pt-4">
        <Timer initialSeconds={phaseSeconds} />
      </div>

      <div className="relative w-full">
        {overlay && isOverlayVisible && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center -translate-y-10 -translate-x-2">
            <div
              className={`
                !px-10 !py-4 rounded-[16px] border-2
                bg-transparent backdrop-blur-md
                text-white text-[26px] font-bold tracking-wide
                ${overlay.borderColor} ${overlay.shadow}
              `}
            >
              {overlay.text}
            </div>
          </div>
        )}

        <VideoChatLayout
          participants={participants}
          maxPlayers={roomInfo.maxUsers}
          selectedUserId={selectedUserId}
          onSelectUser={handleSelectUser}
          chatMessages={lkMessages}
          isChatOpen={isChatOpen}
          onToggleChat={toggleChat}
          onSendMessage={sendMessageSafe}
          currentUserId={myIdentity || "unknown"}
          height="calc(100vh - 120px)"
          padding={16}
          floatingControls={floatingControls}
          alienPickedTargetId={alienPickedIdentity || alienPickedUserId || null}
          alienPickedTargetUserId={alienPickedUserId || null}
          cctvTargetId={cctvTargetIdentity || cctvTargetUserId || null}
          cctvTargetUserId={cctvTargetUserId || null}
          cctvResultAlien={cctvResultAlien}
          disableUserInteraction={isInteractionLockedFinal}
          // ✅✅ 추가 전달
          securityTargetUserId={securityTargetUserId}
          childrenBottom={
            <div className="w-full flex justify-center pt-4 pb-6">
              <ControlBtn onOpenRule={openRule} onOpenRole={openMyRole} />
            </div>
          }
        />
      </div>

      <RuleModal isOpen={isRuleOpen} onClose={closeRule} />
      {isRoleOpen && <RollModal roleType={roleType} onClose={closeMyRole} />}
    </div>
  );
}
