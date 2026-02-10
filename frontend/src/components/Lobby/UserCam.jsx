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

  // ✅✅✅ ALIEN 타겟 표시용 "레드" 팔레트 (요구사항)
  const alienRed = "#ff1c1c";
  const alienRedSoft = "rgba(255, 28, 28, 0.55)";
  const alienRedGlow = "rgba(255, 28, 28, 0.75)";

  return {
    root: {
      width: "100%",
      height: "100%",

      // ✅✅ (반응형/shrink 체인) grid/flex에서 줄어들게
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

    // ✅✅✅ (변경) 1번 클릭(confirmed=false) => 빨간 네온
    alienPicked: {
      border: `4px solid ${alienRed}`,
      boxShadow:
        `0 0 28px ${alienRedSoft}, ` +
        `0 0 62px ${alienRedGlow}, ` +
        `inset 0 0 90px rgba(0,0,0,0.15)`,
      transform: "scale(1.01)",
      filter: "saturate(1.08) contrast(1.02)",
    },

    // ✅✅✅ (변경) 2번 클릭(confirmed=true) => 빨간 네온 + (실제 암전은 아래 렌더 오버레이로 처리)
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

// ✅ 추가: 테마별 dead 슬롯 이미지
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

    // ✅✅✅ (추가)
    tileUserId = "",
    revealedRole = "",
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
      pressedTimerRef.current = setTimeout(() => {
        setIsPressed(false);
      }, 140);

      onClick?.();
    }, [disableCursor, onClick]);

    /**
     * ✅✅✅ 기능은 "첫번째 코드" 그대로 유지
     * - pub 첫번째 값을 사용
     * - track 준비 안되면 400ms 재시도
     * - dead / cctvResult면 detach하고 종료
     */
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

      // ✅ dead / cctvResult면 영상 붙이지 않고 detach
      if (showCctvResult || isDead) {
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
    }, [participant, isVideoMuted, showCctvResult, isDead]);

    if (!participant) return null;

    // ✅✅✅ 최종 상태 계산(기존 유지)
    const finalConfirmed = Boolean(isAlienPickConfirmed);
    const finalPending =
      Boolean(isAlienPickPending) ||
      (!finalConfirmed && Boolean(isAlienPicked));

    const uiFont = '"Orbitron", "Noto Sans KR", sans-serif';
    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    // ✅ 레이어 고정 (이미지/비디오 < 배지)
    const Z_MEDIA = 10;
    const Z_OVERLAY = 60; // 스캔/펄스 같은 효과
    const Z_BADGE = 120; // 모든 배지
    const Z_TOP = 9999; // PROTECTED 같은 최상단

    // ✅✅✅ (추가) 역할 뱃지 사용 여부 + 팔레트
    const hasRoleBadge = Boolean(revealedRole);

    const roleBadge = useMemo(() => {
      const r = String(revealedRole ?? "")
        .trim()
        .toUpperCase();
      if (!r) return null;

      const palette = {
        VIDEO_ENGINEER: {
          bg: "linear-gradient(135deg, rgba(0,191,255,0.92) 0%, rgba(0,60,160,0.78) 60%, rgba(0,0,0,0.65) 100%)",
          border: "rgba(0,191,255,0.45)",
          glow: "0 0 18px rgba(0,191,255,0.35)",
          color: "#fff",
          text: "VIDEO",
        },
        ALIEN: {
          bg: "linear-gradient(135deg, rgba(255,28,28,0.92) 0%, rgba(120,0,0,0.78) 60%, rgba(0,0,0,0.65) 100%)",
          border: "rgba(255,28,28,0.45)",
          glow: "0 0 18px rgba(255,28,28,0.35)",
          color: "#fff",
          text: "ALIEN",
        },
        HUMAN: {
          bg: "linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(220,220,220,0.82) 60%, rgba(0,0,0,0.25) 100%)",
          border: "rgba(255,255,255,0.55)",
          glow: "0 0 14px rgba(255,255,255,0.22)",
          color: "rgba(10,10,10,0.92)",
          text: "HUMAN",
        },
        SYSTEM_ENGINEER: {
          bg: "linear-gradient(135deg, rgba(34,197,94,0.92) 0%, rgba(16,90,44,0.80) 60%, rgba(0,0,0,0.65) 100%)",
          border: "rgba(34,197,94,0.45)",
          glow: "0 0 18px rgba(34,197,94,0.30)",
          color: "#fff",
          text: "SYSTEM",
        },
        PIRATE: {
          bg: "linear-gradient(135deg, rgba(255,159,28,0.92) 0%, rgba(160,70,0,0.80) 60%, rgba(0,0,0,0.65) 100%)",
          border: "rgba(255,159,28,0.45)",
          glow: "0 0 18px rgba(255,159,28,0.30)",
          color: "#fff",
          text: "PIRATE",
        },
      };

      const p = palette[r];
      if (!p) return null;

      return { ...p, role: r };
    }, [revealedRole]);

    return (
      <>
        {/* ✅✅✅ (추가) SYSTEM_ENGINEER / ALIEN 상태 애니메이션 키프레임 (UI만) */}
        <style>{`
          /* SYSTEM_ENGINEER */
          @keyframes seShieldPulse {
            0%   { transform: scale(0.98); opacity: 0.55; }
            50%  { transform: scale(1.04); opacity: 0.85; }
            100% { transform: scale(0.98); opacity: 0.55; }
          }
          @keyframes seShieldSweep {
            0%   { transform: translateX(-120%) skewX(-18deg); opacity: 0.0; }
            20%  { opacity: 0.20; }
            50%  { opacity: 0.14; }
            100% { transform: translateX(120%) skewX(-18deg); opacity: 0.0; }
          }

          /* ALIEN 1st pick (pending) */
          @keyframes alienTargetPulse {
            0%   { transform: scale(0.985); opacity: 0.35; }
            50%  { transform: scale(1.03); opacity: 0.70; }
            100% { transform: scale(0.985); opacity: 0.35; }
          }
          @keyframes alienScan {
            0%   { transform: translateY(-120%); opacity: 0.0; }
            15%  { opacity: 0.25; }
            50%  { opacity: 0.20; }
            100% { transform: translateY(120%); opacity: 0.0; }
          }

          /* ALIEN 2nd pick (confirmed) */
          @keyframes alienConfirmFlicker {
            0%, 100% { opacity: 0.55; }
            10% { opacity: 0.85; }
            20% { opacity: 0.40; }
            35% { opacity: 0.95; }
            55% { opacity: 0.50; }
            70% { opacity: 0.90; }
          }
        `}</style>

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

            // ✅✅✅ ALIEN PICK (red)
            finalPending && styles.alienPicked,
            finalConfirmed && styles.alienPickedConfirmed,

            isAllyAlien && styles.allyAlien,
          )}
          // ✅✅✅ (핵심) Card를 absolute 기준 컨테이너로 강제
          style={{ position: "relative" }}
          bodyStyle={{
            padding: 0,
            height: "100%",

            // ✅✅ (반응형/shrink 체인)
            minHeight: 0,
            minWidth: 0,

            display: "flex",
            flexDirection: "column",
            fontFamily: uiFont,
          }}
          onClick={handleClick}
          hoverable={!disableCursor}
        >
          {/* ✅ 미디어 영역: shrink 허용 */}
          <div
            style={{
              flex: "1 1 auto",
              minHeight: 0,
              minWidth: 0,

              position: "relative",
              overflow: "hidden",
              background: isMorning
                ? "linear-gradient(135deg, rgba(255,255,255,0.90) 0%, rgba(255,243,225,0.78) 100%)"
                : isNight
                  ? "linear-gradient(135deg, rgba(6,5,10,0.96) 0%, rgba(16,8,22,0.94) 60%, rgba(6,5,10,0.98) 100%)"
                  : "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)",
            }}
          >
            {/* =====================================================
                ✅✅✅ ALIEN 1회 선택(=finalPending) / 2회 확정(=finalConfirmed)
                - 기존 로직/암전 유지, "표시"만 강화
               ===================================================== */}
            {!isDead && !showCctvResult && finalPending && !finalConfirmed && (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 16,
                    pointerEvents: "none",
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(255,28,28,0.28) 0%, rgba(255,28,28,0.14) 38%, rgba(0,0,0,0.00) 72%)",
                    animation: "alienTargetPulse 1.05s ease-in-out infinite",
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 17,
                    pointerEvents: "none",
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(255,80,80,0.10) 45%, rgba(255,120,120,0.22) 50%, rgba(255,80,80,0.10) 55%, rgba(0,0,0,0) 100%)",
                    animation: "alienScan 1.35s linear infinite",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: 10,
                    top: 10,
                    zIndex: 41,
                    pointerEvents: "none",
                    padding: "6px 10px",
                    borderRadius: 999,
                    background:
                      "linear-gradient(135deg, rgba(255,28,28,0.92) 0%, rgba(130,0,0,0.78) 60%, rgba(0,0,0,0.55) 100%)",
                    border: "1px solid rgba(255,255,255,0.20)",
                    boxShadow:
                      "0 10px 18px rgba(0,0,0,0.35), 0 0 22px rgba(255,28,28,0.35)",
                    backdropFilter: "blur(6px)",
                    fontFamily: uiFont,
                  }}
                >
                  <span
                    style={{
                      color: "#fff",
                      fontWeight: 900,
                      fontSize: 12,
                      letterSpacing: 1.2,
                      textTransform: "uppercase",
                      textShadow: "0 0 10px rgba(255,120,120,0.25)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    🎯 TARGET
                  </span>
                </div>
              </>
            )}

            {/* ✅✅✅ SYSTEM_ENGINEER 연출(펄스/스윕)만: media 안에서 유지 */}
            {isSecurityPicked && !isDead && !showCctvResult && (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 70,
                    pointerEvents: "none",
                    background:
                      "radial-gradient(circle at 50% 45%, rgba(0,110,255,0.34) 0%, rgba(0,110,255,0.16) 38%, rgba(0,0,0,0.00) 70%)",
                    animation: "seShieldPulse 1.35s ease-in-out infinite",
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 71,
                    pointerEvents: "none",
                    background:
                      "linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(160,210,255,0.10) 45%, rgba(200,240,255,0.22) 50%, rgba(160,210,255,0.10) 55%, rgba(0,0,0,0) 100%)",
                    animation: "seShieldSweep 1.6s linear infinite",
                  }}
                />
              </>
            )}

            {/* ✅✅ 사망자 타일: dead 이미지로 교체 (Z_MEDIA로 고정) */}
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
                  zIndex: Z_MEDIA,
                }}
              />
            )}

            {/* ✅ CCTV 결과 (isDead 조건 제거 + Z_MEDIA로 고정) */}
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
                  zIndex: Z_MEDIA,
                }}
              />
            )}

            {/* ✅ 살아있을 때만 비디오 */}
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
                  zIndex: Z_MEDIA,
                }}
              />
            )}

            {/* ✅ 살아있을 때만 프로필(비디오 꺼짐) */}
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
                  zIndex: Z_MEDIA,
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

            {/* ✅✅✅ 2번 클릭(confirmed=true) => 해당 타일 화면 암전 (기존 유지) */}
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

            {/* ✅✅✅ (추가) confirmed 상태를 더 확실하게: 경고 스트라이프 + 배지 */}
            {!isDead && !showCctvResult && finalConfirmed && (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 31,
                    pointerEvents: "none",
                    background:
                      "repeating-linear-gradient(135deg, rgba(255,28,28,0.22) 0 10px, rgba(0,0,0,0) 10px 22px)",
                    animation: "alienConfirmFlicker 1.1s ease-in-out infinite",
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    zIndex: Z_OVERLAY,
                    pointerEvents: "none",
                    padding: "10px 16px",
                    borderRadius: 12,
                    background:
                      "linear-gradient(135deg, rgba(255,28,28,0.92) 0%, rgba(90,0,0,0.78) 60%, rgba(0,0,0,0.85) 100%)",
                    border: "1px solid rgba(255,255,255,0.18)",
                    boxShadow:
                      "0 18px 36px rgba(0,0,0,0.55), 0 0 42px rgba(255,28,28,0.45)",
                    backdropFilter: "blur(8px)",
                    fontFamily: uiFont,
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      color: "#fff",
                      fontWeight: 1000,
                      fontSize: 18,
                      letterSpacing: 1.4,
                      textTransform: "uppercase",
                      textShadow: "0 0 14px rgba(255,120,120,0.25)",
                      lineHeight: 1.1,
                      whiteSpace: "nowrap",
                    }}
                  >
                    ☠ CONFIRMED
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      color: "rgba(255,255,255,0.92)",
                      fontWeight: 900,
                      fontSize: 11,
                      letterSpacing: 0.6,
                      whiteSpace: "nowrap",
                      opacity: 0.9,
                    }}
                  >
                    ELIMINATION LOCKED
                  </div>
                </div>
              </>
            )}

            {/* ✅✅✅ (변경) 역할 뱃지: 오른쪽 상단 (dead/cctv에서도 표시 + Z_BADGE) */}
            {roleBadge && (
              <div
                style={{
                  position: "absolute",
                  top: 8,
                  left: 8,
                  zIndex: Z_BADGE,
                  pointerEvents: "none",
                  padding: "6px 10px",
                  borderRadius: 999,
                  background: roleBadge.bg,
                  border: `1px solid ${roleBadge.border}`,
                  boxShadow: `0 10px 18px rgba(0,0,0,0.35), ${roleBadge.glow}`,
                  backdropFilter: "blur(6px)",
                  fontFamily: uiFont,
                }}
              >
                <span
                  style={{
                    color: roleBadge.color,
                    fontWeight: 1000,
                    fontSize: 11,
                    letterSpacing: 1.1,
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                    textShadow:
                      roleBadge.role === "HUMAN"
                        ? "none"
                        : "0 0 12px rgba(255,255,255,0.12)",
                  }}
                >
                  {roleBadge.text}
                </span>
              </div>
            )}

            {/* ✅ (변경) 카메라 상태 아이콘: dead만 제외, CCTV에서도 표시 + Z_BADGE */}
            {!isDead && (
              <div
                style={{
                  position: "absolute",
                  // ✅✅✅ role badge가 있으면 아래로 내려서 겹침 방지
                  top: roleBadge ? 40 : 8,
                  right: 8,
                  background: isVideoMuted
                    ? "rgba(255, 0, 0, 0.8)"
                    : "rgba(0, 255, 0, 0.8)",
                  borderRadius: 4,
                  padding: "4px 6px",
                  display: "flex",
                  alignItems: "center",
                  zIndex: Z_BADGE,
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
                  zIndex: Z_BADGE,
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
                  background:
                    "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)",
                  borderRadius: 4,
                  padding: "4px 8px",
                  fontSize: 11,
                  color: "#fff",
                  fontWeight: "bold",
                  zIndex: Z_BADGE,
                  boxShadow: "0 2px 8px rgba(168, 85, 247, 0.5)",
                  letterSpacing: 0.6,
                  fontFamily: uiFont,
                }}
              >
                READY
              </div>
            )}

            {!isDead && isAllyAlien && (
              <div
                style={{
                  position: "absolute",
                  bottom: 10,
                  right: 10,
                  background: "rgba(255, 0, 0, 0.8)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  borderRadius: 8,
                  padding: "4px 8px",
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 900,
                  zIndex: Z_BADGE,
                  boxShadow: "0 0 18px rgba(255, 0, 0, 0.35)",
                  letterSpacing: 0.2,
                  fontFamily: uiFont,
                  pointerEvents: "none",
                }}
              >
                외계인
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
                  zIndex: Z_BADGE,
                  letterSpacing: 0.4,
                  fontFamily: uiFont,
                }}
              >
                LOCKED
              </div>
            )}
          </div>

          {/* ✅ bottom bar: shrink 금지 + ellipsis */}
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

          {/* ✅✅✅ (핵심) PROTECTED / 보호대상 뱃지: Card 최상위 absolute로 분리 */}
          {isSecurityPicked && (
            <>
              <div
                style={{
                  position: "absolute",
                  top: 10,
                  left: "50%",
                  transform: "translateX(-50%)",
                  zIndex: Z_TOP,
                  pointerEvents: "none",
                  padding: "6px 10px",
                  borderRadius: 999,
                  background: "rgba(0,0,0,0.55)",
                  border: "1px solid rgba(0,110,255,0.45)",
                  boxShadow: "0 0 22px rgba(0,110,255,0.45)",
                  fontFamily: uiFont,
                }}
              >
                <span
                  style={{
                    color: "rgba(235,248,255,0.98)",
                    fontSize: 11,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    textTransform: "uppercase",
                    whiteSpace: "nowrap",
                  }}
                >
                  PROTECTED
                </span>
              </div>

              <div
                style={{
                  position: "absolute",
                  left: 10,
                  bottom: 10,
                  zIndex: Z_TOP,
                  pointerEvents: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 10,
                  background:
                    "linear-gradient(135deg, rgba(0,110,255,0.92) 0%, rgba(0,60,160,0.88) 60%, rgba(0,0,0,0.70) 100%)",
                  border: "1px solid rgba(255,255,255,0.22)",
                  boxShadow:
                    "0 10px 20px rgba(0,0,0,0.35), 0 0 26px rgba(0,110,255,0.45)",
                  backdropFilter: "blur(6px)",
                  fontFamily: uiFont,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    background:
                      "radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95) 0%, rgba(180,220,255,0.85) 35%, rgba(0,110,255,0.65) 100%)",
                    boxShadow: "0 0 14px rgba(200,240,255,0.65)",
                    display: "inline-block",
                  }}
                />
                <span
                  style={{
                    color: "#fff",
                    fontWeight: 900,
                    fontSize: 12,
                    letterSpacing: 0.4,
                    whiteSpace: "nowrap",
                  }}
                >
                  🛡️ 보호 대상
                </span>
              </div>
            </>
          )}
        </Card>
      </>
    );
  },
);

UserCam.displayName = "UserCam";
export default UserCam;
