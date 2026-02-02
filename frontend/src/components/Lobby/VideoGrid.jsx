// src/components/Lobby/VideoGrid.jsx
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

    alienPickedTargetId = null,
    alienPickedTargetUserId = null,

    alienPickStatusByTargetUserId = null,

    cctvTargetId = null,
    cctvTargetUserId = null,
    cctvResultAlien = null,

    allyAlienUserId = null,
    securityTargetUserId = null,

    disableUserInteraction = false,

    // ✅ 추가
    theme = "red",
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

    const pickedIdentity = String(alienPickedTargetId ?? "").trim();
    const pickedUserId = String(alienPickedTargetUserId ?? "").trim();

    const cctvId = String(cctvTargetId ?? "").trim();
    const cctvUid = String(cctvTargetUserId ?? "").trim();
    const hasCctvResult = typeof cctvResultAlien === "boolean";

    const selectedKey = String(selectedUserId ?? "").trim();
    const allyId = String(allyAlienUserId ?? "").trim();
    const securityUid = String(securityTargetUserId ?? "").trim();

    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    // ✅ WAITING 박스 테두리/톤 변경 (morning / night / default-red)
    const emptyBorder = isMorning
      ? "rgba(255, 159, 28, 0.55)"
      : isNight
        ? "rgba(168,85,247,0.45)"
        : "var(--color-red-dim)";

    const emptyBg = isMorning
      ? "rgba(255,255,255,0.55)"
      : isNight
        ? "rgba(10, 6, 18, 0.52)"
        : "rgba(0,0,0,0.25)";

    const emptyText = isMorning
      ? "rgba(35,35,35,0.65)"
      : isNight
        ? "rgba(245,233,255,0.62)"
        : "rgba(255,255,255,0.55)";

    const emptyShadow = isNight
      ? "0 0 18px rgba(76,29,149,0.20), inset 0 0 22px rgba(168,85,247,0.10)"
      : "none";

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

          const isPickedLegacy =
            (pickedIdentity && identity === pickedIdentity) ||
            (pickedUserId && tileUserId && tileUserId === pickedUserId);

          const pickState =
            tileUserId && alienPickStatusByTargetUserId
              ? alienPickStatusByTargetUserId[tileUserId]
              : null;

          const isAlienPickPending = Boolean(pickState && pickState.hasPending);
          const isAlienPickConfirmed = Boolean(
            pickState && pickState.hasConfirmed,
          );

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
              isAlienPicked={isPickedLegacy}
              isAlienPickPending={finalPending}
              isAlienPickConfirmed={finalConfirmed}
              disableCursor={disableUserInteraction}
              onClick={() => safeSelect(identity)}
              showCctvResult={isCctvTarget}
              cctvIsAlien={Boolean(cctvResultAlien)}
              isAllyAlien={isAllyAlien}
              isSecurityPicked={isSecurityPicked}
              theme={theme} // ✅ morning/night 반영
            />
          );
        })}

        {Array.from({ length: emptySlots }).map((_, idx) => (
          <div
            key={`empty-${idx}`}
            className="font-ui"
            style={{
              background: emptyBg,
              borderRadius: 8,
              border: `2px dashed ${emptyBorder}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: emptyText,
              fontSize: 14,
              letterSpacing: 0.4,
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
              boxShadow: emptyShadow,
            }}
          >
            WAITING...
          </div>
        ))}
      </div>
    );
  },
);

LobbyVideoGrid.displayName = "LobbyVideoGrid";
export default LobbyVideoGrid;
