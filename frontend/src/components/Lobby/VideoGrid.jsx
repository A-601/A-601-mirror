// src/components/Lobby/VideoGrid.jsx
import { useParticipants as useLKParticipants } from '@livekit/components-react'
import { memo, useMemo } from 'react'
import { useAppStore } from '../../store'
import UserCam from './UserCam'

const unwrap = (p) => p?.participant ?? p

// ✅ LiveKit Participant 판별 로직 수정
const isLiveKitParticipant = (p) => {
  const lk = unwrap(p)
  if (!lk) return false
  const hasIdentity = typeof lk.identity === 'string'
  const hasSid = typeof lk.sid === 'string' || typeof lk.sid === 'number'
  const hasVideoPubs = lk.videoTrackPublications && typeof lk.videoTrackPublications.values === 'function'
  const hasAudioPubs = lk.audioTrackPublications && typeof lk.audioTrackPublications.values === 'function'
  return hasIdentity && (hasSid || hasVideoPubs || hasAudioPubs)
}

const getStableKey = (lk, idx) => {
  const sid = String(lk?.sid ?? '').trim()
  const identity = String(lk?.identity ?? '').trim()
  if (sid) return sid
  if (identity) return identity
  return `p-${idx}`
}

const LobbyVideoGrid = memo(
  ({
    participants: participantsProp,
    maxPlayers = 6,
    selectedUserId,
    onSelectUser,

    // ✅ ALIEN_PICK: identity / userId 둘 다 받기
    alienPickedTargetId = null,
    alienPickedTargetUserId = null,

    // ✅ CCTV 결과 표시
    cctvTargetId = null,
    cctvTargetUserId = null,
    cctvResultAlien = null, // true/false/null

    disableUserInteraction = false,
  }) => {
    const lkParticipants = useLKParticipants()
    const roomInfo = useAppStore((s) => s.roomInfo)
    const userList = useAppStore((s) => s.userList)

    // ✅ participantsProp이 “진짜 LK Participant”일 때만 사용
    const participants = useMemo(() => {
      const arr = Array.isArray(participantsProp) ? participantsProp : null
      if (arr && arr.length > 0 && arr.every(isLiveKitParticipant)) {
        return arr.map(unwrap)
      }
      return lkParticipants
    }, [participantsProp, lkParticipants])

    const gridCols = maxPlayers === 6 ? 3 : 4
    const emptySlots = Math.max(0, maxPlayers - participants.length)

    const getIsReady = (identity) => {
      const user = userList.find(
        (u) => u.userId === identity || u.nickName === identity || String(u.userId) === identity
      )

      // 방장이면 준비 표시 X
      if (user?.userId === roomInfo?.hostId || String(user?.userId) === String(roomInfo?.hostId)) {
        return false
      }
      return user?.isReady ?? false
    }

    const safeSelect = (identity) => {
      if (disableUserInteraction) return
      if (!onSelectUser) return
      onSelectUser(identity)
    }

    // ✅ 하이라이트 비교: identity("Player2") / userId("2") 모두 커버
    const pickedIdentity = String(alienPickedTargetId ?? '').trim()
    const pickedUserId = String(alienPickedTargetUserId ?? '').trim()

    // ✅ CCTV 대상 비교
    const cctvId = String(cctvTargetId ?? '').trim()
    const cctvUid = String(cctvTargetUserId ?? '').trim()
    const hasCctvResult = typeof cctvResultAlien === 'boolean'

    return (
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
          gridTemplateRows: 'repeat(2, 1fr)',
          gap: 12,
        }}
      >
        {participants.map((lk, idx) => {
          const identity = String(lk?.identity ?? '').trim() || `Player${idx + 1}`
          const key = getStableKey(lk, idx)

          // ✅✅ 타일의 userId를 userList에서 매핑 (핵심)
          const tileUserId = String(
            (userList || []).find((u) => String(u?.nickName ?? '') === identity)?.userId ?? ''
          ).trim()

          // ✅✅ isPicked: identity 매칭 + userId 매칭 둘 다
          const isPicked =
            (pickedIdentity && identity === pickedIdentity) ||
            (pickedUserId && tileUserId && tileUserId === pickedUserId)

          // ✅✅ CCTV 대상도 identity / userId 둘 다
          const isCctvTarget =
            hasCctvResult &&
            ((cctvId && identity === cctvId) || (cctvUid && tileUserId && tileUserId === cctvUid))

          return (
            <UserCam
              key={key}
              participant={lk}
              isSelected={String(selectedUserId ?? '') === identity}
              isReady={getIsReady(identity)}
              isAlienPicked={isPicked}
              disableCursor={disableUserInteraction}
              onClick={() => safeSelect(identity)}
              // ✅ CCTV 결과 표시 모드
              showCctvResult={isCctvTarget}
              cctvIsAlien={Boolean(cctvResultAlien)}
            />
          )
        })}

        {Array.from({ length: emptySlots }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            style={{
              background: 'rgba(26, 26, 46, 0.5)',
              borderRadius: 8,
              border: '2px dashed rgba(255, 0, 0, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#4b5563',
              fontSize: 14,
            }}
          >
            대기 중...
          </div>
        ))}
      </div>
    )
  }
)

LobbyVideoGrid.displayName = 'LobbyVideoGrid'
export default LobbyVideoGrid
