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

  // ✅ userList (userId <-> nickName(identity) 매핑)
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

  // ✅✅ 사망자 목록 (userId 문자열)
  const deadUserIds = useAppStore((s) => s.deadUserIds)

  // ✅✅ 내가 죽었는지 여부 (myUserId는 숫자 userId)
  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? '').trim()
    if (!me) return false
    return (deadUserIds || []).includes(me)
  }, [myUserId, deadUserIds])

  // ✅✅ 죽으면 채팅 송신 차단 (수신은 그대로)
  const sendMessageSafe = useCallback(
    (...args) => {
      if (isMeDead) {
        // console.log('[NightContainer] blocked chat send: dead user')
        return false
      }
      return sendMessage?.(...args)
    },
    [isMeDead, sendMessage]
  )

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

  // ✅ ALIEN_PICK: identity + userId 둘 다 저장 (비교 실패 방지)
  const [alienPickedIdentity, setAlienPickedIdentity] = useState(null) // "Player5"
  const [alienPickedUserId, setAlienPickedUserId] = useState(null) // "5"

  // ✅ SYSTEM_ENGINEER 1회 제한(로컬 state)
  const [hasUsedSecurity, setHasUsedSecurity] = useState(false)

  // ✅ VIDEO_ENGINEER CCTV 결과 표시용 (로컬 state)
  const [cctvTargetIdentity, setCctvTargetIdentity] = useState(null) // "Player3"
  const [cctvTargetUserId, setCctvTargetUserId] = useState(null) // "3"
  const [cctvResultAlien, setCctvResultAlien] = useState(null) // true/false/null

  // ✅ 공통 변환: identity(Player5) -> userId("5")
  const resolveTargetUserId = useCallback(
    (clickedIdentity) => {
      const id = String(clickedIdentity ?? '').trim()
      if (!id) return ''

      if (/^\d+$/.test(id)) return id

      const found = (userList || []).find(
        (u) => String(u?.nickName ?? '') === id || String(u?.userId ?? '') === id
      )
      return String(found?.userId ?? '').trim()
    },
    [userList]
  )

  // ✅ 공통 변환: userId("5") -> identity("Player5")
  const resolveIdentityByUserId = useCallback(
    (uid) => {
      const id = String(uid ?? '').trim()
      if (!id) return ''

      if (/^\d+$/.test(id)) {
        const found = (userList || []).find((u) => String(u?.userId ?? '') === id)
        return String(found?.nickName ?? '').trim() || ''
      }

      return id
    },
    [userList]
  )

  // ✅ identity(Player5) -> userId("5")도 역으로 구함
  const resolveUserIdByIdentity = useCallback(
    (identity) => {
      const id = String(identity ?? '').trim()
      if (!id) return ''
      if (/^\d+$/.test(id)) return id

      const found = (userList || []).find((u) => String(u?.nickName ?? '') === id)
      return String(found?.userId ?? '').trim()
    },
    [userList]
  )

  // ✅ game.service.js가 발행한 ALIEN_PICK 이벤트 수신
  useEffect(() => {
    const onAlienPick = (e) => {
      const raw = String(e?.detail?.targetUserId ?? '').trim()
      if (!raw) return

      const identity = resolveIdentityByUserId(raw) || (/^\d+$/.test(raw) ? '' : raw)
      const uid = /^\d+$/.test(raw) ? raw : resolveUserIdByIdentity(raw)

      setAlienPickedIdentity(identity || null)
      setAlienPickedUserId(uid || null)

      // console.log('[NightContainer] ALIEN_PICK normalized:', { raw, identity, uid })
    }

    window.addEventListener('ALIEN_PICK', onAlienPick)
    return () => window.removeEventListener('ALIEN_PICK', onAlienPick)
  }, [resolveIdentityByUserId, resolveUserIdByIdentity])

  // ✅ CCTV 결과(VIDEO_VIEW) 수신 → 마지막으로 찍은 타겟 타일을 결과 이미지로 바꿈
  useEffect(() => {
    const onVideoView = (e) => {
      const alien = Boolean(e?.detail?.alien ?? false)
      setCctvResultAlien(alien)
      // console.log('[NightContainer] VIDEO_VIEW:', { alien, cctvTargetIdentity, cctvTargetUserId })
    }

    window.addEventListener('VIDEO_VIEW', onVideoView)
    return () => window.removeEventListener('VIDEO_VIEW', onVideoView)
  }, [cctvTargetIdentity, cctvTargetUserId])

  // ✅ roleType 바뀌면 SYSTEM_ENGINEER 1회 제한 리셋
  useEffect(() => {
    if (roleType === 'SYSTEM_ENGINEER') {
      setHasUsedSecurity(false)
    }
  }, [roleType])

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

  // ✅ SYSTEM_ENGINEER 1회 사용 후 “상호작용 잠금”
  // ✅✅ + 내가 죽었으면 항상 잠금 (행동 금지)
  const isInteractionLocked = useMemo(() => {
    if (isMeDead) return true
    return roleType === 'SYSTEM_ENGINEER' && hasUsedSecurity
  }, [roleType, hasUsedSecurity, isMeDead])

  // ✅ TargetCursor 자체도 잠금 시 비활성
  // ✅✅ + 내가 죽었으면 비활성 (클릭도 막혀있지만 커서도 숨김)
  const shouldEnableTargetCursor = useMemo(() => {
    if (isMeDead) return false
    const roleUsesCursor = ['ALIEN', 'SYSTEM_ENGINEER', 'VIDEO_ENGINEER'].includes(roleType)
    if (!roleUsesCursor) return false
    if (roleType === 'SYSTEM_ENGINEER' && hasUsedSecurity) return false
    return true
  }, [roleType, hasUsedSecurity, isMeDead])

  const handleSelectUser = useCallback(
    (userId) => {
      if (isInteractionLocked) return

      setSelectedUserId(userId)

      const clickedIdentity = typeof userId === 'string' ? userId : userId?.identity
      if (!clickedIdentity) return
      if (clickedIdentity === (myUserId || 'unknown')) return

      const rid = String(roomId ?? '').trim()
      if (!rid) {
        console.warn('[NightContainer] action: missing roomId')
        return
      }

      // ✅ publish는 userId(숫자 문자열)
      const targetUserId = resolveTargetUserId(clickedIdentity)
      if (!targetUserId) {
        console.warn('[NightContainer] resolveTargetUserId failed:', clickedIdentity)
        return
      }

      if (roleType === 'ALIEN') {
        gameService.alienKill(rid, targetUserId)
        return
      }

      if (roleType === 'SYSTEM_ENGINEER') {
        const ok = gameService.securityPick(rid, targetUserId)
        if (ok) setHasUsedSecurity(true)
        return
      }

      // ✅✅ VIDEO_ENGINEER: CCTV publish + 타겟 기억
      if (roleType === 'VIDEO_ENGINEER') {
        setCctvTargetIdentity(String(clickedIdentity))
        setCctvTargetUserId(String(targetUserId))
        setCctvResultAlien(null) // 이전 결과 초기화

        gameService.cctvPick(rid, targetUserId)
        return
      }
    },
    [isInteractionLocked, myUserId, roleType, roomId, resolveTargetUserId]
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
          // ✅✅ 죽으면 송신 차단 래핑
          onSendMessage={sendMessageSafe}
          currentUserId={myIdentity || 'unknown'} // ✅✅ 채팅 식별자는 LK identity로 통일
          height="calc(100vh - 120px)"
          padding={16}
          floatingControls={floatingControls}
          // ✅ 하이라이트 비교 실패 방지: identity/userId 둘 다 내려줌
          alienPickedTargetId={alienPickedIdentity || alienPickedUserId || null}
          alienPickedTargetUserId={alienPickedUserId || null}
          // ✅ CCTV 결과 표시
          cctvTargetId={cctvTargetIdentity || cctvTargetUserId || null}
          cctvTargetUserId={cctvTargetUserId || null}
          cctvResultAlien={cctvResultAlien} // true/false/null
          // ✅✅ 죽으면 클릭/상호작용 잠금
          disableUserInteraction={isInteractionLocked}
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
