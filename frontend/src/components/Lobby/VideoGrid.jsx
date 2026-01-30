import { useParticipants as useLKParticipants } from "@livekit/components-react";
import { memo, useMemo } from "react";
import { useAppStore } from "../../store";
import UserCam from "./UserCam";

const unwrap = (p) => p?.participant ?? p;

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

    // ✅ 기존 단일 pick(호환)
    alienPickedTargetId = null,
    alienPickedTargetUserId = null,

    // ✅✅ 추가: 타겟별 pending/confirmed 상태
    alienPickStatusByTargetUserId = null,

    cctvTargetId = null,
    cctvTargetUserId = null,
    cctvResultAlien = null,

    allyAlienUserId = null,
    securityTargetUserId = null,

    disableUserInteraction = false,
  }) => {
    const lkParticipants = useLKParticipants();
    const roomInfo = useAppStore((s) => s.roomInfo);
    const userList = useAppStore((s) => s.userList);

    const deadUserIds = useAppStore((s) => s.deadUserIds);
    const myUserId = useAppStore((s) => s.myUserId);

    const isGameStarted = useAppStore((s) => s.isGameStarted);

    const isMeDead = useMemo(() => {
      const me = String(myUserId ?? "").trim();
      if (!me) return false;
      return (deadUserIds || []).includes(me);
    }, [myUserId, deadUserIds]);

    const participants = useMemo(() => {
      const arr = Array.isArray(participantsProp) ? participantsProp : null;
      if (arr && arr.length > 0 && arr.every(isLiveKitParticipant)) {
        return arr.map(unwrap);
      }
      return lkParticipants;
    }, [participantsProp, lkParticipants]);

    const visibleParticipants = useMemo(() => {
      if (isMeDead) return participants;

      const deadSet = new Set((deadUserIds || []).map((x) => String(x).trim()));
      if (deadSet.size === 0) return participants;

      return (participants || []).filter((lk, idx) => {
        const identity =
          String(lk?.identity ?? "").trim() || `Player${idx + 1}`;

        const tileUserId = String(
          (userList || []).find((u) => String(u?.nickName ?? "") === identity)
            ?.userId ?? "",
        ).trim();

        if (!tileUserId) return true;
        return !deadSet.has(tileUserId);
      });
    }, [participants, isMeDead, deadUserIds, userList]);

    const gridCols = maxPlayers === 6 ? 3 : 4;
    const emptySlots = Math.max(0, maxPlayers - visibleParticipants.length);

    const getIsReady = (identity) => {
      if (isGameStarted) return false;

      const user = userList.find(
        (u) =>
          u.userId === identity ||
          u.nickName === identity ||
          String(u.userId) === identity,
      );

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

    // (기존)
    const pickedIdentity = String(alienPickedTargetId ?? "").trim();
    const pickedUserId = String(alienPickedTargetUserId ?? "").trim();

    const cctvId = String(cctvTargetId ?? "").trim();
    const cctvUid = String(cctvTargetUserId ?? "").trim();
    const hasCctvResult = typeof cctvResultAlien === "boolean";

    const selectedKey = String(selectedUserId ?? "").trim();
    const allyId = String(allyAlienUserId ?? "").trim();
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

          const tileUserId = String(
            (userList || []).find((u) => String(u?.nickName ?? "") === identity)
              ?.userId ?? "",
          ).trim();

          const isSelected =
            (selectedKey && identity === selectedKey) ||
            (selectedKey && tileUserId && tileUserId === selectedKey);

          // ✅ 기존: 단일 pick 판단(호환)
          const isPickedLegacy =
            (pickedIdentity && identity === pickedIdentity) ||
            (pickedUserId && tileUserId && tileUserId === pickedUserId);

          // ✅✅ 신규: 타겟 userId 기반 pending/confirmed
          const pickState =
            tileUserId && alienPickStatusByTargetUserId
              ? alienPickStatusByTargetUserId[tileUserId]
              : null;

          const isAlienPickPending = Boolean(pickState && pickState.hasPending);
          const isAlienPickConfirmed = Boolean(
            pickState && pickState.hasConfirmed,
          );

          // ✅ 신규 맵이 없으면 레거시를 pending으로 처리(안전)
          const finalPending =
            isAlienPickPending || (!isAlienPickConfirmed && isPickedLegacy);
          const finalConfirmed = isAlienPickConfirmed;

          const isCctvTarget =
            hasCctvResult &&
            ((cctvId && identity === cctvId) ||
              (cctvUid && tileUserId && tileUserId === cctvUid));

          const isAllyAlien =
            Boolean(allyId) && Boolean(tileUserId) && tileUserId === allyId;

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
              // ✅ (기존 prop 유지)
              isAlienPicked={isPickedLegacy}
              // ✅✅ 신규: pending/confirmed 분리 전달
              isAlienPickPending={finalPending}
              isAlienPickConfirmed={finalConfirmed}
              disableCursor={disableUserInteraction}
              onClick={() => safeSelect(identity)}
              showCctvResult={isCctvTarget}
              cctvIsAlien={Boolean(cctvResultAlien)}
              isAllyAlien={isAllyAlien}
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
