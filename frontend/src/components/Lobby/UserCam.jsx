// src/components/Lobby/UserCam.jsx
import {
  useIsSpeaking,
  useTrackMutedIndicator,
} from "@livekit/components-react";
import { Card } from "antd";
import { createStyles } from "antd-style";
import { Track } from "livekit-client";
import { Video, VideoOff } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../../store";

/* =========================
 * Styles
 * ========================= */
const useStyles = createStyles((_, props) => {
  const uiTheme = String(props?.theme ?? "red");
  const isMorning = uiTheme === "morning" || uiTheme === "blue";
  const isNight = uiTheme === "night" || uiTheme === "purple";

  const accent = isMorning
    ? "#ff9f1c"
    : isNight
      ? "#a855f7"
      : "var(--color-red)";

  const accentHover = isMorning ? "#ffd166" : isNight ? "#c084fc" : "#ff4444";

  const accentDim = isMorning
    ? "rgba(255,159,28,0.55)"
    : isNight
      ? "rgba(168,85,247,0.45)"
      : "var(--color-red-dim)";

  const glow = isMorning
    ? "0px 10px 26px rgba(0,0,0,0.10), 0px 0px 34px rgba(255,159,28,0.18)"
    : isNight
      ? "0 18px 40px rgba(0,0,0,0.30), 0 0 48px rgba(76,29,149,0.28)"
      : "0px 0px 50px #7a0606";

  const hoverGlow = isMorning
    ? "0 8px 18px rgba(0,0,0,0.14), 0 0 42px rgba(255,209,102,0.25)"
    : isNight
      ? "0 12px 26px rgba(0,0,0,0.36), 0 0 62px rgba(168,85,247,0.28)"
      : "0 4px 12px rgba(255, 0, 0, 0.5)";

  const alienRed = "#ff1c1c";
  const alienRedSoft = "rgba(255, 28, 28, 0.55)";
  const alienRedGlow = "rgba(255, 28, 28, 0.75)";

  return {
    root: {
      width: "100%",
      height: "100%",

      // ✅ flex/grid 축소 체인 완성
      minWidth: 0,
      minHeight: 0,

      background: isMorning
        ? "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,245,225,0.86) 100%)"
        : isNight
          ? "linear-gradient(135deg, rgba(8,6,14,0.96) 0%, rgba(20,8,30,0.92) 55%, rgba(8,6,14,0.98) 100%)"
          : "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
      borderRadius: 8,
      boxShadow: glow,
      border: `2px solid ${accent}`,
      transition: "all 0.3s",
      overflow: "hidden",
      "&:hover": {
        borderColor: accentHover,
        boxShadow: hoverGlow,
      },
    },

    pressed: {
      transform: "scale(0.96) translateY(2px)",
      filter: "brightness(0.95) saturate(1.2) contrast(1.05)",
      boxShadow:
        "0 0 0 1px rgba(255,255,255,0.14), " +
        "0 10px 30px rgba(0,0,0,0.22), " +
        (isMorning
          ? "0 0 85px rgba(255, 159, 28, 0.35), "
          : isNight
            ? "0 0 95px rgba(168, 85, 247, 0.38), "
            : "0 0 85px rgba(255, 0, 0, 0.45), ") +
        "inset 0 0 40px rgba(255,255,255,0.12)",
      transition:
        "transform 120ms ease, filter 120ms ease, box-shadow 120ms ease",
    },

    disabled: {
      opacity: 0.75,
      filter: "grayscale(0.15)",
      "&:hover": {
        borderColor: accent,
        boxShadow: glow,
        transform: "none",
      },
    },

    selected: {
      border: "2px solid #00BFFF",
      boxShadow: "0 4px 20px rgba(0, 191, 255, 0.7)",
    },

    securityPicked: {
      border: "4px solid rgba(0, 110, 255, 1)",
      boxShadow:
        "0 0 26px rgba(0, 110, 255, 0.95), " +
        "0 0 90px rgba(0, 110, 255, 0.85), " +
        "inset 0 0 140px rgba(0, 110, 255, 0.38)",
      transform: "scale(1.015)",
      filter: "saturate(1.2) contrast(1.05)",
    },

    speaking: {
      border: "2px solid #00FF00",
      boxShadow: "0 4px 20px rgba(0, 255, 0, 0.7)",
    },

    ready: {
      border: "3px solid #a855f7",
      boxShadow:
        "0 0 30px rgba(168, 85, 247, 0.6), inset 0 0 60px rgba(168, 85, 247, 0.15)",
      "&:hover": {
        border: "3px solid #c084fc",
        boxShadow:
          "0 0 40px rgba(168, 85, 247, 0.8), inset 0 0 80px rgba(168, 85, 247, 0.2)",
      },
    },

    alienPicked: {
      border: `4px solid ${alienRed}`,
      boxShadow:
        `0 0 28px ${alienRedSoft}, ` +
        `0 0 62px ${alienRedGlow}, ` +
        `inset 0 0 90px rgba(0,0,0,0.15)`,
      transform: "scale(1.01)",
      filter: "saturate(1.08) contrast(1.02)",
    },

    alienPickedConfirmed: {
      border: `4px solid ${alienRed}`,
      boxShadow:
        `0 0 40px rgba(255, 28, 28, 0.85), ` +
        `0 0 95px rgba(255, 28, 28, 0.65), ` +
        `inset 0 0 160px rgba(0,0,0,0.35)`,
      transform: "scale(1.012)",
      filter: "saturate(1.05) contrast(1.02)",
    },

    allyAlien: {
      border: "3px solid rgba(0, 191, 255, 0.9)",
      boxShadow:
        "0 0 40px rgba(0, 191, 255, 0.55), inset 0 0 70px rgba(0, 191, 255, 0.12)",
    },

    bottomBar: {
      borderTop: `1px solid ${accentDim}`,
    },

    profileRing: {
      border: `3px solid ${accentDim}`,
      boxShadow: isMorning
        ? "0 0 26px rgba(255, 159, 28, 0.18)"
        : isNight
          ? "0 0 34px rgba(76,29,149,0.28)"
          : "0 0 30px rgba(255, 0, 0, 0.2)",
    },
  };
});

/* =========================
 * Helpers
 * ========================= */
const getProfileImageById = (id) => {
  try {
    return new URL(`../../assets/${id}.webp`, import.meta.url).href;
  } catch {
    return new URL(`../../assets/1.webp`, import.meta.url).href;
  }
};

const getCctvResultImage = (isAlien) => {
  try {
    return new URL(
      `../../assets/${isAlien ? "alien_result.webp" : "human_result.webp"}`,
      import.meta.url,
    ).href;
  } catch {
    return "";
  }
};

const getDeadSlotImage = (theme) => {
  const t = String(theme ?? "")
    .trim()
    .toLowerCase();
  const isMorning = t === "morning" || t === "blue";
  const isNight = t === "night" || t === "purple";

  try {
    if (isMorning) {
      return new URL(`../../assets/morning_dead.webp`, import.meta.url).href;
    }
    if (isNight) {
      return new URL(`../../assets/night_dead.webp`, import.meta.url).href;
    }
    return new URL(`../../assets/night_dead.webp`, import.meta.url).href;
  } catch {
    return "";
  }
};

// ✅ camera pub를 안전하게 찾는 helper
const getCameraPub = (participant) => {
  if (!participant?.videoTrackPublications) return null;
  try {
    // LiveKit v2: publications is Map-like
    const pubs = Array.from(
      participant.videoTrackPublications.values?.() ?? [],
    );
    // camera source 우선
    const bySource = pubs.find((p) => p?.source === Track.Source.Camera);
    return bySource ?? pubs[0] ?? null;
  } catch {
    return null;
  }
};

/* =========================
 * Component
 * ========================= */
const UserCam = memo(
  ({
    participant,

    isSelected,
    isReady = false,

    isAlienPicked = false,
    isAlienPickPending = false,
    isAlienPickConfirmed = false,

    disableCursor = false,
    onClick,

    showCctvResult = false,
    cctvIsAlien = false,

    isAllyAlien = false,
    isSecurityPicked = false,

    theme = "red",
    isDead = false,
  }) => {
    const { styles, cx } = useStyles({ theme });

    const userList = useAppStore((s) => s.userList);
    const videoRef = useRef(null);

    const [isPressed, setIsPressed] = useState(false);
    const pressedTimerRef = useRef(null);

    const isSpeaking = useIsSpeaking(participant);

    const { isMuted: isAudioMuted } = useTrackMutedIndicator({
      participant,
      source: Track.Source.Microphone,
    });

    const { isMuted: isVideoMuted } = useTrackMutedIndicator({
      participant,
      source: Track.Source.Camera,
    });

    const isLocal = participant?.isLocal ?? false;
    const nickname = participant?.identity || "Unknown";

    const profileImageId = useMemo(() => {
      const identity = String(participant?.identity ?? "").trim();
      if (!identity) return 1;

      let u = (userList || []).find(
        (x) => String(x?.nickName ?? "").trim() === identity,
      );

      if (!u) {
        u = (userList || []).find(
          (x) => String(x?.userId ?? "").trim() === identity,
        );
      }

      const img = Number(u?.image);
      if (Number.isFinite(img) && img >= 1 && img <= 8) return img;
      return 1;
    }, [participant?.identity, userList]);

    const profileImageSrc = getProfileImageById(profileImageId);

    const deadSlotSrc = useMemo(() => {
      if (!isDead) return null;
      return getDeadSlotImage(theme);
    }, [isDead, theme]);

    const cctvResultSrc = useMemo(
      () => (showCctvResult ? getCctvResultImage(cctvIsAlien) : null),
      [showCctvResult, cctvIsAlien],
    );

    useEffect(() => {
      return () => {
        if (pressedTimerRef.current) {
          clearTimeout(pressedTimerRef.current);
          pressedTimerRef.current = null;
        }
      };
    }, []);

    const handleClick = useCallback(() => {
      if (disableCursor) return;

      setIsPressed(true);
      if (pressedTimerRef.current) clearTimeout(pressedTimerRef.current);
      pressedTimerRef.current = setTimeout(() => setIsPressed(false), 140);

      onClick?.();
    }, [disableCursor, onClick]);

    // ✅ video attach/detach 안정화
    useEffect(() => {
      const videoEl = videoRef.current;
      if (!participant || !videoEl) return;

      const pub = getCameraPub(participant);
      const track = pub?.track;

      const detach = () => {
        try {
          track?.detach?.(videoEl);
        } catch {}
      };

      // dead / cctvResult / videoMuted면 영상 안 붙임
      if (showCctvResult || isDead || isVideoMuted) {
        detach();
        return () => detach();
      }

      let mounted = true;

      const attach = async () => {
        // track 준비 타이밍 안정화
        await new Promise((r) => setTimeout(r, 60));
        if (!mounted) return;

        const pub2 = getCameraPub(participant);
        const track2 = pub2?.track;
        if (track2?.attach) {
          try {
            track2.attach(videoEl);
          } catch {}
        }
      };

      attach();

      return () => {
        mounted = false;
        detach();
      };
    }, [participant, isVideoMuted, showCctvResult, isDead]);

    if (!participant) return null;

    const finalConfirmed = Boolean(isAlienPickConfirmed);
    const finalPending =
      Boolean(isAlienPickPending) ||
      (!finalConfirmed && Boolean(isAlienPicked));

    const uiFont = '"Orbitron", "Noto Sans KR", sans-serif';
    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    return (
      <Card
        className={cx(
          "font-ui",
          !disableCursor && "cursor-target",
          styles.root,
          disableCursor && styles.disabled,
          isReady && styles.ready,
          isSelected && styles.selected,
          isSecurityPicked && styles.securityPicked,
          !disableCursor && isPressed && styles.pressed,
          isSpeaking && styles.speaking,
          finalPending && styles.alienPicked,
          finalConfirmed && styles.alienPickedConfirmed,
          isAllyAlien && styles.allyAlien,
        )}
        styles={{
          body: {
            padding: 0,
            height: "100%",
            minHeight: 0, // ✅ 추가
            minWidth: 0, // ✅ 추가
            display: "flex",
            flexDirection: "column",
            fontFamily: uiFont,
          },
        }}
        onClick={handleClick}
        hoverable={!disableCursor}
      >
        {/* ✅ 미디어 영역: flex shrink 허용 */}
        <div
          style={{
            flex: "1 1 auto",
            minHeight: 0, // ✅ 추가
            minWidth: 0, // ✅ 추가
            position: "relative",
            overflow: "hidden",
            background: isMorning
              ? "linear-gradient(135deg, rgba(255,255,255,0.90) 0%, rgba(255,243,225,0.78) 100%)"
              : isNight
                ? "linear-gradient(135deg, rgba(6,5,10,0.96) 0%, rgba(16,8,22,0.94) 60%, rgba(6,5,10,0.98) 100%)"
                : "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)",
          }}
        >
          {isDead && deadSlotSrc && (
            <img
              src={deadSlotSrc}
              alt="dead-slot"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                zIndex: 8,
              }}
            />
          )}

          {!isDead && showCctvResult && cctvResultSrc && (
            <img
              src={cctvResultSrc}
              alt="cctv-result"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                zIndex: 5,
              }}
            />
          )}

          {!isDead && !showCctvResult && !isVideoMuted && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted={isLocal}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                backgroundColor: "#000",
                transform: "scaleX(-1)",
              }}
            />
          )}

          {!isDead && !showCctvResult && isVideoMuted && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: isMorning
                  ? "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,245,225,0.88) 70%)"
                  : isNight
                    ? "radial-gradient(circle, rgba(20,8,30,0.95) 0%, rgba(0,0,0,0.98) 75%)"
                    : "radial-gradient(circle, #1a1a2e 0%, #000 100%)",
              }}
            >
              <img
                src={profileImageSrc}
                alt="profile"
                className={styles.profileRing}
                style={{
                  width: 110,
                  height: 110,
                  borderRadius: "50%",
                  objectFit: "cover",
                }}
              />
            </div>
          )}

          {!isDead && !showCctvResult && finalConfirmed && (
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.88)",
                zIndex: 30,
              }}
            />
          )}

          {!isDead && !showCctvResult && (
            <div
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                background: isVideoMuted
                  ? "rgba(255, 0, 0, 0.8)"
                  : "rgba(0, 255, 0, 0.8)",
                borderRadius: 4,
                padding: "4px 6px",
                display: "flex",
                alignItems: "center",
                zIndex: 40,
              }}
            >
              {isVideoMuted ? (
                <VideoOff size={14} color="#fff" />
              ) : (
                <Video size={14} color="#fff" />
              )}
            </div>
          )}

          {!isDead && isLocal && (
            <div
              style={{
                position: "absolute",
                top: 8,
                left: 8,
                background: "rgba(0, 191, 255, 0.8)",
                borderRadius: 4,
                padding: "4px 8px",
                fontSize: 12,
                color: "#fff",
                fontWeight: "bold",
                zIndex: 40,
                fontFamily: uiFont,
              }}
            >
              ME
            </div>
          )}

          {!isDead && isReady && (
            <div
              style={{
                position: "absolute",
                top: 8,
                left: isLocal ? 40 : 8,
                background: "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)",
                borderRadius: 4,
                padding: "4px 8px",
                fontSize: 11,
                color: "#fff",
                fontWeight: "bold",
                zIndex: 40,
                boxShadow: "0 2px 8px rgba(168, 85, 247, 0.5)",
                letterSpacing: 0.6,
                fontFamily: uiFont,
              }}
            >
              READY
            </div>
          )}

          {!isDead && isAllyAlien && !showCctvResult && (
            <div
              style={{
                position: "absolute",
                bottom: 10,
                right: 10,
                background: "rgba(0, 191, 255, 0.88)",
                border: "1px solid rgba(255,255,255,0.25)",
                borderRadius: 8,
                padding: "4px 8px",
                color: "#fff",
                fontSize: 11,
                fontWeight: 900,
                zIndex: 40,
                boxShadow: "0 6px 16px rgba(0,191,255,0.25)",
                letterSpacing: 0.2,
                fontFamily: uiFont,
              }}
            >
              ALLY
            </div>
          )}

          {disableCursor && !isDead && (
            <div
              style={{
                position: "absolute",
                bottom: 10,
                left: 10,
                background: "rgba(0,0,0,0.55)",
                border: isNight
                  ? "1px solid rgba(168,85,247,0.30)"
                  : "1px solid var(--color-red-dim)",
                borderRadius: 6,
                padding: "4px 8px",
                color: "#fff",
                fontSize: 11,
                zIndex: 40,
                letterSpacing: 0.4,
                fontFamily: uiFont,
              }}
            >
              LOCKED
            </div>
          )}
        </div>

        {/* ✅ bottom bar: shrink 금지 */}
        <div
          className={styles.bottomBar}
          style={{
            flex: "0 0 auto",
            padding: "8px 12px",
            background: isMorning
              ? "rgba(255,255,255,0.72)"
              : isNight
                ? "rgba(0,0,0,0.55)"
                : "rgba(0, 0, 0, 0.5)",
            fontFamily: uiFont,
          }}
        >
          <span
            style={{
              color: isMorning ? "#1b1b1b" : isNight ? "#f5e9ff" : "#fff",
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: 0.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "block",
            }}
            title={nickname}
          >
            {nickname}
          </span>
        </div>
      </Card>
    );
  },
);

UserCam.displayName = "UserCam";
export default UserCam;
