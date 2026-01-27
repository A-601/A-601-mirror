// src/containers/NightContainer.jsx
import { useCallback, useMemo, useState, useEffect } from 'react'
import { MessageCircle } from 'lucide-react'

import RuleModal from '../components/modal/ruleModal'
import RollModal from '../components/InGame/roll'
import Timer from '../components/InGame/Timer'

import VideoChatLayout from '../components/common/VideoChatLayout'
import { useParticipants } from '../hooks/lobby/useParticipants'
import { useLiveKitChat } from '../hooks/lobby/useLiveKitChat'
import { useAppStore, useRoomStore } from '../store'

import TargetCursor from '../components/common/TargetCursor'
import ControlBtn from '../components/InGame/controlBtn'

import { gameService } from '../api/services/game.service'

export default function NightContainer() {
  const { participants, myUserId, roomInfo } = useParticipants()
  const { messages: lkMessages, send: sendMessage } = useLiveKitChat({
    currentUserId: myUserId || 'unknown',
  })

  // ✅ roomId 확보 (store 우선, 없으면 roomInfo fallback)
  const roomIdFromStore = useRoomStore((s) => s.roomId)
  const roomId = useMemo(() => {
    const a = String(roomIdFromStore ?? '').trim()
    if (a) return a
    const b = String(roomInfo?.roomId ?? '').trim()
    return b || ''
  }, [roomIdFromStore, roomInfo?.roomId])

  // ✅ role은 store만
  const myRole = useAppStore((s) => s.myRole)
  const roleType = useMemo(() => myRole ?? 'HUMAN', [myRole])

  const [selectedUserId, setSelectedUserId] = useState(null)
  const [isChatOpen, setIsChatOpen] = useState(false)

  const [isRuleOpen, setIsRuleOpen] = useState(false)
  const [isRoleOpen, setIsRoleOpen] = useState(false)

  const [isOverlayVisible, setIsOverlayVisible] = useState(true)

  const toggleChat = useCallback(() => setIsChatOpen((p) => !p), [])
  const openRule = useCallback(() => setIsRuleOpen(true), [])
  const closeRule = useCallback(() => setIsRuleOpen(false), [])
  const openMyRole = useCallback(() => setIsRoleOpen(true), [])
  const closeMyRole = useCallback(() => setIsRoleOpen(false), [])

  const phaseSeconds = useAppStore((s) => s.phaseSeconds)

  const roleOverlayConfig = useMemo(
    () => ({
      ALIEN: {
        text: '잡아먹을 사람을 고르세요',
        borderColor: 'border-red-500',
        shadow: 'shadow-[0_0_40px_rgba(255,0,0,0.4)]',
      },
      SYSTEM_ENGINEER: {
        text: '살릴 사람을 고르세요',
        borderColor: 'border-blue-500',
        shadow: 'shadow-[0_0_40px_rgba(0,120,255,0.4)]',
      },
      VIDEO_ENGINEER: {
        text: '의심되는 사람을 고르세요',
        borderColor: 'border-blue-500',
        shadow: 'shadow-[0_0_40px_rgba(0,120,255,0.4)]',
      },
    }),
    []
  )

  const overlay = roleOverlayConfig[roleType] ?? null

  useEffect(() => {
    if (!overlay) {
      setIsOverlayVisible(false)
      return
    }

    setIsOverlayVisible(true)
    const t = setTimeout(() => setIsOverlayVisible(false), 5000)
    return () => clearTimeout(t)
  }, [overlay, roleType])

  const handleSelectUser = useCallback(
    (userId) => {
      setSelectedUserId(userId)

      const clickedId = typeof userId === 'string' ? userId : userId?.identity
      if (!clickedId) return
      if (clickedId === (myUserId || 'unknown')) return

      // ✅ night + ALIEN: 타겟 클릭 시 즉시 publish
      if (roleType === 'ALIEN') {
        const rid = String(roomId ?? '').trim()
        if (!rid) {
          console.warn('[NightContainer] alienKill: missing roomId')
          return
        }
        gameService.alienKill(rid, clickedId)
      }
    },
    [myUserId, roleType, roomId]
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
      {['ALIEN', 'SYSTEM_ENGINEER', 'VIDEO_ENGINEER'].includes(roleType) && (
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
                !px-10 !py-4
                rounded-[16px]
                border-2
                bg-transparent backdrop-blur-md
                text-white text-[26px] font-bold
                tracking-wide
                ${overlay.borderColor}
                ${overlay.shadow}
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
          onSendMessage={sendMessage}
          currentUserId={myUserId || 'unknown'}
          height="calc(100vh - 120px)"
          padding={16}
          floatingControls={floatingControls}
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
  )
}
