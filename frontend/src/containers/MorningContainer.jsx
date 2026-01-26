// src/containers/IngameContainer.jsx
import { useCallback, useMemo, useState } from 'react'
import { MessageCircle } from 'lucide-react'

import RuleModal from '../components/modal/ruleModal'
import RollModal from '../components/InGame/roll'
import Timer from '../components/InGame/Timer'

import VideoChatLayout from '../components/common/VideoChatLayout'
import { useParticipants } from '../hooks/lobby/useParticipants'
import { useLiveKitChat } from '../hooks/lobby/useLiveKitChat'
import { useSessionStorageValue } from '../hooks/lobby/useSessionStorageValue'
import { useAppStore } from '../store'

import TargetCursor from '../components/common/TargetCursor'
import PirateModal from '../components/modal/pirateModal'

export default function IngameContainer() {
  const { participants, myUserId, roomInfo } = useParticipants()
  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myUserId || 'unknown',
  })

  const myRole = useAppStore((s) => s.myRole)

  const sessionRole = useSessionStorageValue('role', null)
  const roleType = useMemo(() => (myRole ?? sessionRole ?? 'HUMAN'), [myRole, sessionRole])

  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(false)

  const [isRuleOpen, setIsRuleOpen] = useState(false)
  const [isRoleOpen, setIsRoleOpen] = useState(false)

  const [isPirateOpen, setIsPirateOpen] = useState(false)

  const toggleChat = useCallback(() => setIsChatOpen((p) => !p), [])

  const openRule = useCallback(() => setIsRuleOpen(true), [])
  const closeRule = useCallback(() => setIsRuleOpen(false), [])

  const openMyRole = useCallback(() => setIsRoleOpen(true), [])
  const closeMyRole = useCallback(() => setIsRoleOpen(false), [])

  const closePirate = useCallback(() => setIsPirateOpen(false), [])

  const handleSelectUser = useCallback(
    (userId) => {
      setSelectedUserId(userId)

      const clickedId = typeof userId === 'string' ? userId : userId?.identity
      if (!clickedId) return

      // 본인 클릭 방지(원하면 제거 가능)
      if (clickedId === (myUserId || 'unknown')) return

      if (roleType === 'PIRATE') {
        setIsPirateOpen(true)
      }
    },
    [roleType, myUserId]
  )

  const floatingControls = !isChatOpen ? (
    <div className="fixed right-6 bottom-6 z-50 flex items-center gap-3">
      <button
        onClick={openRule}
        className="cursor-target h-[56px] px-4 rounded-full border border-[#ff0000]/60 text-white bg-[#0c0713]/70 backdrop-blur-sm shadow-[0_0_18px_rgba(255,0,0,0.25)] hover:brightness-125 transition"
      >
        롤
      </button>

      <button
        onClick={openMyRole}
        className="cursor-target h-[56px] px-4 rounded-full border border-[#ff0000]/60 text-white bg-[#0c0713]/70 backdrop-blur-sm shadow-[0_0_18px_rgba(255,0,0,0.25)] hover:brightness-125 transition"
      >
        내 역할
      </button>

      <button
        onClick={toggleChat}
        className="cursor-target"
        style={{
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
        }}
      >
        <MessageCircle size={24} color="#fff" />
      </button>
    </div>
  ) : null

  return (
    <div style={{ width: '100%', minHeight: '100vh', background: 'transparent' }}>
      {roleType === 'PIRATE' && (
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
        <Timer initialSeconds={60} />
      </div>

      <VideoChatLayout
        participants={participants}
        maxPlayers={roomInfo.maxUsers}
        selectedUserId={selectedUserId}
        onSelectUser={handleSelectUser}
        chatMessages={lkMessages}
        isChatOpen={isChatOpen}
        onToggleChat={toggleChat}
        onSendMessage={sendMessage}
        currentUserId={myUserId || 'unknown'}
        height="calc(100vh - 120px)"
        padding={16}
        floatingControls={floatingControls}
        childrenBottom={null}
      />

      <RuleModal isOpen={isRuleOpen} onClose={closeRule} />
      {isRoleOpen && <RollModal roleType={roleType} onClose={closeMyRole} />}

      {/* PIRATE 전용 모달 */}
      {isPirateOpen && (
        <PirateModal
          isOpen={isPirateOpen}
          onClose={closePirate}
          targetUserId={selectedUserId} // pirateModal에서 필요하면 사용
        />
      )}
    </div>
  )
}
