// src/pages/Lobby/stages/MorningStage.jsx
import { MessageCircle } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import RollModal from "../../../components/InGame/roll";
import Timer from "../../../components/InGame/Timer";
import RuleModal from "../../../components/modal/ruleModal";

import VideoChatLayout from "../../../components/common/VideoChatLayout";
import { useIdentityMapper } from "../../../hooks/lobby/useIdentityMapper";
import { useLiveKitChat } from "../../../hooks/lobby/useLiveKitChat";
import { useParticipants } from "../../../hooks/lobby/useParticipants";
import { useAppStore } from "../../../store";

import TargetCursor from "../../../components/common/TargetCursor";
import ControlBtn from "../../../components/InGame/controlBtn";
import PirateModal from "../../../components/modal/pirateModal";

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
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [isRuleOpen, setIsRuleOpen] = useState(false);
  const [isRoleOpen, setIsRoleOpen] = useState(false);
  const [isPirateOpen, setIsPirateOpen] = useState(false);

  const toggleChat = useCallback(() => setIsChatOpen((p) => !p), []);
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

      <div className="w-full flex items-center justify-center pt-4">
        <Timer initialSeconds={phaseSeconds} />
      </div>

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
        // ✅✅ 동료 외계인 표시 (백엔드 userId)
        allyAlienUserId={allyAlienUserId}
        childrenBottom={
          <div className="w-full flex justify-center pt-4 pb-6">
            <ControlBtn onOpenRule={openRule} onOpenRole={openMyRole} />
          </div>
        }
      />

      <RuleModal isOpen={isRuleOpen} onClose={closeRule} />
      {isRoleOpen && <RollModal roleType={roleType} onClose={closeMyRole} />}

      {isPirateOpen && (
        <PirateModal
          isOpen={isPirateOpen}
          onClose={closePirate}
          targetUserId={selectedUserId}
        />
      )}
    </div>
  );
}
