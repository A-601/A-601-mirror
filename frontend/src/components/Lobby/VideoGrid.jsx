import { useParticipants as useLKParticipants } from "@livekit/components-react";
import { memo, useMemo } from "react";
import { useAppStore } from "../../store";
import UserCam from "./UserCam";

const unwrap = (p) => p?.participant ?? p;

// ✅ LiveKit Participant 판별 로직 수정
const isLiveKitParticipant = (p) => {
  const lk = unwrap(p);
  if (!lk) return false;
  const hasIdentity = typeof lk.identity === "string";
  const hasSid = typeof lk.sid === "string" || typeof lk.sid === "number";
  const hasVideoPubs =
    lk.videoTrackPublications &&
    typeof lk.videoTrackPublications.values === "function";
  const hasAudioPubs =
    lk.audioTrackPublications &&
    typeof lk.audioTrackPublications.values === "function";
  return hasIdentity && (hasSid || hasVideoPubs || hasAudioPubs);
};

const getStableKey = (lk, idx) => {
  const sid = String(lk?.sid ?? "").trim();
  const identity = String(lk?.identity ?? "").trim();
  if (sid) return sid;
  if (identity) return identity;
  return `p-${idx}`;
};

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

    // ✅✅ 동료 외계인 표시용 (backend userId, 예: "6")
    allyAlienUserId = null,

    // ✅✅ 추가: SYSTEM_ENGINEER 선택 대상(userId) 파란 glow 표시용
    securityTargetUserId = null,

    disableUserInteraction = false,
  }) => {
    const lkParticipants = useLKParticipants();
    const roomInfo = useAppStore((s) => s.roomInfo);
    const userList = useAppStore((s) => s.userList);

    // ✅✅ 사망자 목록 + 내 userId
    const deadUserIds = useAppStore((s) => s.deadUserIds);
    const myUserId = useAppStore((s) => s.myUserId);

    // ✅✅ 추가: 게임 시작 여부 (READY 제거용)
    const isGameStarted = useAppStore((s) => s.isGameStarted);

    // ✅✅ 내가 죽었는지
    const isMeDead = useMemo(() => {
      const me = String(myUserId ?? "").trim();
      if (!me) return false;
      return (deadUserIds || []).includes(me);
    }, [myUserId, deadUserIds]);

    // ✅ participantsProp이 “진짜 LK Participant”일 때만 사용
    const participants = useMemo(() => {
      const arr = Array.isArray(participantsProp) ? participantsProp : null;
      if (arr && arr.length > 0 && arr.every(isLiveKitParticipant)) {
        return arr.map(unwrap);
      }
      return lkParticipants;
    }, [participantsProp, lkParticipants]);

    // ✅✅ 살아있는 사람은 죽은 사람 타일을 제거 (죽은 사람은 관전이므로 그대로)
    const visibleParticipants = useMemo(() => {
      if (isMeDead) return participants;

      const deadSet = new Set((deadUserIds || []).map((x) => String(x).trim()));
      if (deadSet.size === 0) return participants;

      return (participants || []).filter((lk, idx) => {
        const identity =
          String(lk?.identity ?? "").trim() || `Player${idx + 1}`;

        // identity("Player5") -> userId("5") 매핑
        const tileUserId = String(
          (userList || []).find((u) => String(u?.nickName ?? "") === identity)
            ?.userId ?? "",
        ).trim();

        // 매핑 실패 시에는 “안전하게” 보여줌 (잘못 숨겨지는 것 방지)
        if (!tileUserId) return true;

        return !deadSet.has(tileUserId);
      });
    }, [participants, isMeDead, deadUserIds, userList]);

    const gridCols = maxPlayers === 6 ? 3 : 4;
    const emptySlots = Math.max(0, maxPlayers - visibleParticipants.length);

    const getIsReady = (identity) => {
      // ✅✅ 추가: 게임 시작하면 READY 표시 제거(기존 로직은 유지)
      if (isGameStarted) return false;

      const user = userList.find(
        (u) =>
          u.userId === identity ||
          u.nickName === identity ||
          String(u.userId) === identity,
      );

      // 방장이면 준비 표시 X
      if (
        user?.userId === roomInfo?.hostId ||
        String(user?.userId) === String(roomInfo?.hostId)
      ) {
        return false;
      }
      return user?.isReady ?? false;
    };

    const safeSelect = (identity) => {
      if (disableUserInteraction) return;
      if (!onSelectUser) return;
      onSelectUser(identity);
    };

    // ✅ 하이라이트 비교: identity("Player2") / userId("2") 모두 커버
    const pickedIdentity = String(alienPickedTargetId ?? "").trim();
    const pickedUserId = String(alienPickedTargetUserId ?? "").trim();

    // ✅ CCTV 대상 비교
    const cctvId = String(cctvTargetId ?? "").trim();
    const cctvUid = String(cctvTargetUserId ?? "").trim();
    const hasCctvResult = typeof cctvResultAlien === "boolean";

    // ✅✅ 선택 비교도 identity/userId 둘 다 커버 (MorningContainer는 userId를 넣는 구조)
    const selectedKey = String(selectedUserId ?? "").trim();

    // ✅✅ 동료 외계인(backend userId) 정규화
    const allyId = String(allyAlienUserId ?? "").trim();

    // ✅✅ SYSTEM_ENGINEER 선택 타겟(userId) 정규화
    const securityUid = String(securityTargetUserId ?? "").trim();

    return (
      <div
        style={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: `repeat(${gridCols}, 1fr)`,
          gridTemplateRows: "repeat(2, 1fr)",
          gap: 12,
        }}
      >
        {visibleParticipants.map((lk, idx) => {
          const identity =
            String(lk?.identity ?? "").trim() || `Player${idx + 1}`;
          const key = getStableKey(lk, idx);

          // ✅✅ 타일의 userId를 userList에서 매핑 (핵심)
          const tileUserId = String(
            (userList || []).find((u) => String(u?.nickName ?? "") === identity)
              ?.userId ?? "",
          ).trim();

          // ✅✅ isSelected: identity 매칭 + userId 매칭 둘 다
          const isSelected =
            (selectedKey && identity === selectedKey) ||
            (selectedKey && tileUserId && tileUserId === selectedKey);

          // ✅✅ isPicked: identity 매칭 + userId 매칭 둘 다
          const isPicked =
            (pickedIdentity && identity === pickedIdentity) ||
            (pickedUserId && tileUserId && tileUserId === pickedUserId);

          // ✅✅ CCTV 대상도 identity / userId 둘 다
          const isCctvTarget =
            hasCctvResult &&
            ((cctvId && identity === cctvId) ||
              (cctvUid && tileUserId && tileUserId === cctvUid));

          // ✅✅ 동료 외계인 표시: backend userId 비교
          const isAllyAlien =
            Boolean(allyId) && Boolean(tileUserId) && tileUserId === allyId;

          // ✅✅ 추가: SYSTEM_ENGINEER 선택 타겟 표시(blue glow)
          const isSecurityPicked =
            Boolean(securityUid) &&
            Boolean(tileUserId) &&
            tileUserId === securityUid;

          return (
            <UserCam
              key={key}
              participant={lk}
              isSelected={isSelected}
              isReady={getIsReady(identity)}
              isAlienPicked={isPicked}
              disableCursor={disableUserInteraction}
              onClick={() => safeSelect(identity)}
              // ✅ CCTV 결과 표시 모드
              showCctvResult={isCctvTarget}
              cctvIsAlien={Boolean(cctvResultAlien)}
              // ✅ 동료 외계인 표시
              isAllyAlien={isAllyAlien}
              // ✅✅ 추가: SYSTEM_ENGINEER 선택 하이라이트
              isSecurityPicked={isSecurityPicked}
            />
          );
        })}

        {Array.from({ length: emptySlots }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            style={{
              background: "rgba(26, 26, 46, 0.5)",
              borderRadius: 8,
              border: "2px dashed rgba(255, 0, 0, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#4b5563",
              fontSize: 14,
            }}
          >
            대기 중...
          </div>
        ))}
      </div>
    );
  },
);

LobbyVideoGrid.displayName = "LobbyVideoGrid";
export default LobbyVideoGrid;
