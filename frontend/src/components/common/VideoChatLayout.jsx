import VideoGrid from '../Lobby/VideoGrid'
import ChatPanel from '../Lobby/ChatPanel'
import { MessageCircle } from 'lucide-react'

export default function VideoChatLayout({
  participants,
  maxPlayers,
  selectedUserId,
  onSelectUser,

  chatMessages,
  isChatOpen,
  onToggleChat,
  onSendMessage,
  currentUserId,

  childrenBottom = null,
  floatingControls = null,
  height = 'calc(100vh - 180px)',
  padding = 16,
}) {
  return (
    <>
      <div style={{ display: 'flex', gap: 16, height, padding, background: 'none', }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16, transition: 'all 0.3s ease' }}>
          <VideoGrid
            participants={participants}
            maxPlayers={maxPlayers}
            selectedUserId={selectedUserId}
            onSelectUser={onSelectUser}
          />
          {childrenBottom}
        </div>

        <ChatPanel
          messages={chatMessages}
          isOpen={isChatOpen}
          onClose={onToggleChat}
          onSendMessage={onSendMessage}
          currentUserId={currentUserId}
        />
      </div>

      {/* floating controls 우선 */}
      {!isChatOpen && floatingControls}

      {/* floating controls 없으면 기본 채팅 버튼 */}
      {!isChatOpen && !floatingControls && (
        <button
          onClick={onToggleChat}
          style={{
            position: 'fixed',
            right: 24,
            bottom: 24,
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: '#FF0000',
            border: 'none',
            boxShadow: '0 4px 12px rgba(255, 0, 0, 0.5)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease',
            zIndex: 50,
          }}
        >
          <MessageCircle size={24} color="#fff" />
        </button>
      )}
    </>
  )
}
