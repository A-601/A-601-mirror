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

  return {
    root: {
      width: "100%",
      height: "100%",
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
      border: "4px solid #a855f7",
      boxShadow:
        "0 0 60px rgba(168, 85, 247, 0.6), inset 0 0 80px rgba(168, 85, 247, 0.15)",
      transform: "scale(1.01)",
    },

    alienPickedConfirmed: {
      border: "4px solid rgba(168, 85, 247, 1)",
      boxShadow:
        "0 0 85px rgba(168, 85, 247, 0.9), inset 0 0 140px rgba(168, 85, 247, 0.22)",
      transform: "scale(1.012)",
      filter: "saturate(1.08) contrast(1.02)",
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
      pressedTimerRef.current = setTimeout(() => {
        setIsPressed(false);
      }, 140);

      onClick?.();
    }, [disableCursor, onClick]);

    useEffect(() => {
      if (!participant || !videoRef.current) return;

      const videoEl = videoRef.current;
      let mounted = true;

      const detachVideo = () => {
        try {
          const pub = participant.videoTrackPublications.values().next().value;
          if (pub?.track && videoEl) pub.track.detach(videoEl);
        } catch {}
      };

      if (showCctvResult) {
        detachVideo();
        return () => detachVideo();
      }

      const attachVideo = async () => {
        await new Promise((r) => setTimeout(r, 100));
        if (!mounted) return;

        const pub = participant.videoTrackPublications.values().next().value;
        if (pub?.track && videoEl) {
          pub.track.attach(videoEl);
        } else {
          setTimeout(attachVideo, 400);
        }
      };

      if (!isVideoMuted) attachVideo();

      return () => {
        mounted = false;
        detachVideo();
      };
    }, [participant, isVideoMuted, showCctvResult]);

    if (!participant) return null;

    const finalConfirmed = Boolean(isAlienPickConfirmed);
    const finalPending =
      Boolean(isAlienPickPending) ||
      (!finalConfirmed && Boolean(isAlienPicked));

    const uiFont = '"Orbitron", "Noto Sans KR", sans-serif';

    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    // ✅✅ 요청 반영: 1번 클릭(pending) = 전체 보라 / 2번 클릭(confirmed) = 더 진한 전체 보라
    const showPurpleOverlay =
      (finalPending || finalConfirmed) && !showCctvResult;

    const overlayStyle = useMemo(() => {
      if (!showPurpleOverlay) return null;

      if (finalConfirmed) {
        return {
          background:
            "radial-gradient(circle at 50% 45%, rgba(168,85,247,0.38) 0%, rgba(76,29,149,0.34) 55%, rgba(0,0,0,0.55) 100%)",
          filter: "saturate(1.15) contrast(1.05)",
          opacity: 1,
        };
      }

      // pending
      return {
        background:
          "radial-gradient(circle at 50% 45%, rgba(168,85,247,0.22) 0%, rgba(76,29,149,0.20) 60%, rgba(0,0,0,0.35) 100%)",
        filter: "saturate(1.05)",
        opacity: 1,
      };
    }, [showPurpleOverlay, finalConfirmed]);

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
            display: "flex",
            flexDirection: "column",
            fontFamily: uiFont,
          },
        }}
        onClick={handleClick}
        hoverable={!disableCursor}
      >
        <div
          style={{
            flex: 1,
            position: "relative",
            overflow: "hidden",
            background: isMorning
              ? "linear-gradient(135deg, rgba(255,255,255,0.90) 0%, rgba(255,243,225,0.78) 100%)"
              : isNight
                ? "linear-gradient(135deg, rgba(6,5,10,0.96) 0%, rgba(16,8,22,0.94) 60%, rgba(6,5,10,0.98) 100%)"
                : "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)",
          }}
        >
          {/* ✅✅ 전체 보라 오버레이: pending/confirmed 둘 다 적용 */}
          {finalPending && !finalConfirmed && !showCctvResult && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 5,
                pointerEvents: "none",

                background: `
                  radial-gradient(
                    circle at 50% 45%,
                    rgba(168, 85, 247, 0.38) 0%,
                    rgba(124, 58, 237, 0.45) 55%,
                    rgba(30, 10, 60, 0.55) 100%
                  )
                `,

                filter: "brightness(0.75) saturate(1.05)",
                boxShadow: "inset 0 0 80px rgba(168, 85, 247, 0.35)",
              }}
            />
          )}

          {/* ✅ confirmed일 때 살짝 더 “압박감” 느낌의 베일 추가 */}
          {finalConfirmed && !showCctvResult && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 6,
                pointerEvents: "none",

                /* 🔴 Deep red blood veil */
                background: `
                  radial-gradient(
                    circle at 50% 45%,
                    rgba(180, 0, 0, 0.75) 0%,
                    rgba(120, 0, 0, 0.88) 45%,
                    rgba(40, 0, 0, 0.96) 100%
                  )
                `,

                /* 거의 안 보이게 */
                filter: "brightness(0.22) contrast(1.35) saturate(1.25)",

                /* 살짝 번지는 느낌 */
                backdropFilter: "blur(1.2px)",

                /* 내부에서 피처럼 조여오는 느낌 */
                boxShadow: "inset 0 0 140px rgba(120, 0, 0, 0.65)",
              }}
            />
          )}

          {showCctvResult && cctvResultSrc && (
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

          {!showCctvResult && !isVideoMuted && (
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

          {!showCctvResult && isVideoMuted && (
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

          {!showCctvResult && (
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
                zIndex: 10,
              }}
            >
              {isVideoMuted ? (
                <VideoOff size={14} color="#fff" />
              ) : (
                <Video size={14} color="#fff" />
              )}
            </div>
          )}

          {isLocal && (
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
                zIndex: 10,
                fontFamily: uiFont,
              }}
            >
              ME
            </div>
          )}

          {isReady && (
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
                zIndex: 10,
                boxShadow: "0 2px 8px rgba(168, 85, 247, 0.5)",
                letterSpacing: 0.6,
                fontFamily: uiFont,
              }}
            >
              READY
            </div>
          )}

          {isAllyAlien && !showCctvResult && (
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
                zIndex: 12,
                boxShadow: "0 6px 16px rgba(0,191,255,0.25)",
                letterSpacing: 0.2,
                fontFamily: uiFont,
              }}
            >
              ALLY
            </div>
          )}

          {disableCursor && (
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
                zIndex: 10,
                letterSpacing: 0.4,
                fontFamily: uiFont,
              }}
            >
              LOCKED
            </div>
          )}
        </div>

        <div
          className={styles.bottomBar}
          style={{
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
            }}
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
