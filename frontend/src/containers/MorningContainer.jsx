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

import ControlBtn from '../components/InGame/controlBtn'

export default function MorningContainer() {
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
      if (clickedId === (myUserId || 'unknown')) return

      if (roleType === 'PIRATE') setIsPirateOpen(true)
    },
    [roleType, myUserId]
  )

  // ✅ 채팅 버튼만 floating (중복 렌더 제거)
  const floatingControls = !isChatOpen ? (
    <div className="fixed right-6 bottom-6 z-50">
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
    <div style={{ width: '100%', minHeight: '100vh', background: 'none' }}>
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
        // ✅ BeforeGameContainer처럼 “자리 차지”하는 하단 영역으로 삽입
        childrenBottom={
          <div className="w-full flex justify-center pt-4 pb-6">
            <ControlBtn onOpenRule={openRule} onOpenRole={openMyRole} />
          </div>
        }
      />

      <RuleModal isOpen={isRuleOpen} onClose={closeRule} />
      {isRoleOpen && <RollModal roleType={roleType} onClose={closeMyRole} />}

      {isPirateOpen && (
        <PirateModal isOpen={isPirateOpen} onClose={closePirate} targetUserId={selectedUserId} />
      )}
    </div>
  )
}
