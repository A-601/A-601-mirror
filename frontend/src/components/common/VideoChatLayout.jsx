import { MessageCircle } from "lucide-react";
import ChatPanel from "../Lobby/ChatPanel";
import VideoGrid from "../Lobby/VideoGrid";

export default function VideoChatLayout({
  participants,
  maxPlayers,
  selectedUserId,
  onSelectUser,

  // ✅ ALIEN_PICK 하이라이트용
  alienPickedTargetId = null, // "Player5"
  alienPickedTargetUserId = null, // "5"

  // ✅ CCTV 결과 표시용
  cctvTargetId = null,
  cctvTargetUserId = null,
  cctvResultAlien = null, // true/false/null

  // ✅ SYSTEM_ENGINEER 1회 사용 후 등: 상호작용 잠금(타일 클릭 등)
  disableUserInteraction = false,

  // ✅✅ 사망자 등 "채팅 송신"만 막고 싶을 때
  isChatDisabled = false,

  // ✅✅ 동료 외계인 표시용 (백엔드 userId, 예: "6")
  allyAlienUserId = null,

  // ✅✅ 추가: SYSTEM_ENGINEER 선택 대상(userId) 파란 glow 표시용
  securityTargetUserId = null,

  chatMessages,
  isChatOpen,
  onToggleChat,
  onSendMessage,
  currentUserId,

  childrenBottom = null,
  floatingControls = null,
  height = "calc(100vh - 180px)",
  padding = 16,
}) {
  return (
    <>
      <div
        style={{
          display: "flex",
          gap: 16,
          height,
          padding,
          background: "none",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            transition: "all 0.3s ease",
          }}
        >
          <VideoGrid
            participants={participants}
            maxPlayers={maxPlayers}
            selectedUserId={selectedUserId}
            onSelectUser={onSelectUser}
            alienPickedTargetId={alienPickedTargetId}
            alienPickedTargetUserId={alienPickedTargetUserId}
            disableUserInteraction={disableUserInteraction}
            // ✅ CCTV 결과 표시
            cctvTargetId={cctvTargetId}
            cctvTargetUserId={cctvTargetUserId}
            cctvResultAlien={cctvResultAlien}
            // ✅ 동료 외계인 표시 (backend userId)
            allyAlienUserId={allyAlienUserId}
            // ✅✅ 추가 전달
            securityTargetUserId={securityTargetUserId}
          />
          {childrenBottom}
        </div>

        <ChatPanel
          messages={chatMessages}
          isOpen={isChatOpen}
          onClose={onToggleChat}
          onSendMessage={onSendMessage}
          currentUserId={currentUserId}
          disabled={isChatDisabled}
        />
      </div>

      {!isChatOpen && floatingControls}

      {!isChatOpen && !floatingControls && (
        <button
          onClick={onToggleChat}
          style={{
            position: "fixed",
            right: 24,
            bottom: 24,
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
            zIndex: 50,
          }}
        >
          <MessageCircle size={24} color="#fff" />
        </button>
      )}
    </>
  );
}
