// src/containers/MorningContainer.jsx
import { useCallback, useMemo, useState } from 'react'
import { MessageCircle } from 'lucide-react'

import RuleModal from '../components/modal/ruleModal'
import RollModal from '../components/InGame/roll'
import Timer from '../components/InGame/Timer'

import VideoChatLayout from '../components/common/VideoChatLayout'
import { useParticipants } from '../hooks/lobby/useParticipants'
import { useLiveKitChat } from '../hooks/lobby/useLiveKitChat'
import { useAppStore } from '../store'

import TargetCursor from '../components/common/TargetCursor'
import PirateModal from '../components/modal/pirateModal'
import ControlBtn from '../components/InGame/controlBtn'

export default function MorningContainer() {
  const { participants, myUserId, roomInfo } = useParticipants()

  // ✅ GAME_STATUS userList로 identity(Player5) -> userId("5") 매핑
  const userList = useAppStore((s) => s.userList)

  // ✅✅ 숫자 myUserId -> LiveKit identity("PlayerX")로 변환 (채팅용)
  const myIdentity = useMemo(() => {
    const me = String(myUserId ?? '').trim()
    if (!me) return ''
    return String((userList || []).find((u) => String(u?.userId) === me)?.nickName ?? '').trim()
  }, [myUserId, userList])

  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myIdentity || 'unknown',
  })

  // ✅ role은 store만
  const myRole = useAppStore((s) => s.myRole)
  const roleType = useMemo(() => myRole ?? 'HUMAN', [myRole])

  // ✅✅ 사망 판정 (myUserId는 숫자 userId)
  const deadUserIds = useAppStore((s) => s.deadUserIds)
  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? '').trim()
    return me && (deadUserIds || []).includes(me)
  }, [myUserId, deadUserIds])

  const sendMessageSafe = useCallback(
    (...args) => {
      if (isMeDead) {
        // console.log('[MorningContainer] blocked chat send: dead user')
        return false
      }
      return sendMessage?.(...args)
    },
    [isMeDead, sendMessage]
  )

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

  const phaseSeconds = useAppStore((s) => s.phaseSeconds)

  // ✅ identity -> userId 변환 함수
  const identityToUserId = useCallback(
    (identity) => {
      const key = String(identity ?? '').trim()
      if (!key) return null
      const found = (userList || []).find((u) => u?.nickName === key)
      return found?.userId ?? null
    },
    [userList]
  )

  const handleSelectUser = useCallback(
    (pOrId) => {
      const identity =
        typeof pOrId === 'string' ? pOrId : String(pOrId?.identity ?? pOrId?.id ?? '').trim()

      if (!identity) return

      const targetId = identityToUserId(identity)
      if (!targetId) {
        console.warn('[MorningContainer] target userId not found for identity:', identity)
        return
      }

      setSelectedUserId(targetId)

      if (String(targetId) === String(myUserId || '')) return

      if (roleType === 'PIRATE') setIsPirateOpen(true)
    },
    [identityToUserId, myUserId, roleType]
  )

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
        onSendMessage={sendMessageSafe} // ✅✅ 사망 시 송신 차단
        currentUserId={myIdentity || 'unknown'} // ✅✅ 채팅 식별자는 LK identity로 통일
        height="calc(100vh - 120px)"
        padding={16}
        floatingControls={floatingControls}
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
