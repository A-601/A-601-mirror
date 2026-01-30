import { MessageCircle } from "lucide-react";
import ChatPanel from "../Lobby/ChatPanel";
import VideoGrid from "../Lobby/VideoGrid";

export default function VideoChatLayout({
  participants,
  maxPlayers,
  selectedUserId,
  onSelectUser,

  // ✅ ALIEN_PICK 하이라이트용(기존)
  alienPickedTargetId = null,
  alienPickedTargetUserId = null,

  // ✅✅ 추가: 타겟별 pending/confirmed 상태 맵
  alienPickStatusByTargetUserId = null,

  // ✅ CCTV 결과 표시용
  cctvTargetId = null,
  cctvTargetUserId = null,
  cctvResultAlien = null,

  disableUserInteraction = false,
  isChatDisabled = false,

  allyAlienUserId = null,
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
            // ✅ 기존 유지
            alienPickedTargetId={alienPickedTargetId}
            alienPickedTargetUserId={alienPickedTargetUserId}
            // ✅✅ 신규 전달
            alienPickStatusByTargetUserId={alienPickStatusByTargetUserId}
            disableUserInteraction={disableUserInteraction}
            cctvTargetId={cctvTargetId}
            cctvTargetUserId={cctvTargetUserId}
            cctvResultAlien={cctvResultAlien}
            allyAlienUserId={allyAlienUserId}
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
