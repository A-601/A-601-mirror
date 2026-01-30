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
const useStyles = createStyles(() => ({
  root: {
    width: "100%",
    height: "100%",
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    borderRadius: 8,
    boxShadow: "0px 0px 50px #7a0606",
    border: "2px solid #FF0000",
    transition: "all 0.3s",
    overflow: "hidden",
    "&:hover": {
      borderColor: "#ff4444",
      boxShadow: "0 4px 12px rgba(255, 0, 0, 0.5)",
    },
  },

  pressed: {
    transform: "scale(0.96) translateY(2px)",
    filter: "brightness(0.85) saturate(1.35) contrast(1.1)",
    boxShadow:
      "0 0 0 1px rgba(255,255,255,0.10), " +
      "0 10px 30px rgba(0,0,0,0.55), " +
      "0 0 85px rgba(255, 0, 0, 0.45), " +
      "inset 0 0 40px rgba(255,255,255,0.10)",
    transition:
      "transform 120ms ease, filter 120ms ease, box-shadow 120ms ease",
  },

  disabled: {
    opacity: 0.75,
    filter: "grayscale(0.15)",
    "&:hover": {
      borderColor: "#FF0000",
      boxShadow: "0px 0px 50px #7a0606",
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

  // ✅ pending(confirmed=false): 보라 shadow만 (기존과 동일하게 사용)
  alienPicked: {
    border: "4px solid #a855f7",
    boxShadow:
      "0 0 60px rgba(168, 85, 247, 0.6), inset 0 0 80px rgba(168, 85, 247, 0.15)",
    transform: "scale(1.01)",
  },

  // ✅ confirmed=true: shadow 강화(테두리 유지) + fill은 렌더에서 overlay로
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
}));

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

    // ✅ 기존 호환
    isAlienPicked = false,

    // ✅✅ 신규: pending/confirmed 분리
    isAlienPickPending = false,
    isAlienPickConfirmed = false,

    disableCursor = false,
    onClick,

    showCctvResult = false,
    cctvIsAlien = false,

    isAllyAlien = false,
    isSecurityPicked = false,
  }) => {
    const { styles, cx } = useStyles();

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
    const nickname = participant?.identity || "알 수 없음";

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

    // ✅✅ 최종 상태: 신규 prop 우선, 없으면 legacy로 pending 처리
    const finalConfirmed = Boolean(isAlienPickConfirmed);
    const finalPending =
      Boolean(isAlienPickPending) ||
      (!finalConfirmed && Boolean(isAlienPicked));

    return (
      <Card
        className={cx(
          !disableCursor && "cursor-target",
          styles.root,
          disableCursor && styles.disabled,
          isReady && styles.ready,
          isSelected && styles.selected,
          isSecurityPicked && styles.securityPicked,
          !disableCursor && isPressed && styles.pressed,
          isSpeaking && styles.speaking,

          // ✅ pending shadow
          finalPending && styles.alienPicked,

          // ✅ confirmed shadow 강화
          finalConfirmed && styles.alienPickedConfirmed,

          isAllyAlien && styles.allyAlien,
        )}
        styles={{
          body: {
            padding: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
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
            background: "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)",
          }}
        >
          {/* ✅✅ confirmed=true 일 때: 화면 보라색 fill overlay */}
          {finalConfirmed && !showCctvResult && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(168, 85, 247, 0.22)",
                zIndex: 4,
                pointerEvents: "none",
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
                background: "radial-gradient(circle, #1a1a2e 0%, #000 100%)",
              }}
            >
              <img
                src={profileImageSrc}
                alt="profile"
                style={{
                  width: 110,
                  height: 110,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "3px solid rgba(255, 0, 0, 0.4)",
                  boxShadow: "0 0 30px rgba(255, 0, 0, 0.2)",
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
              }}
            >
              나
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
              }}
            >
              동료
            </div>
          )}

          {disableCursor && (
            <div
              style={{
                position: "absolute",
                bottom: 10,
                left: 10,
                background: "rgba(0,0,0,0.55)",
                border: "1px solid rgba(255,0,0,0.35)",
                borderRadius: 6,
                padding: "4px 8px",
                color: "#fff",
                fontSize: 11,
                zIndex: 10,
              }}
            >
              선택 완료
            </div>
          )}

          {/* isAudioMuted 값은 살아있음(필요하면 UI 추가 가능) */}
        </div>

        <div
          style={{
            padding: "8px 12px",
            borderTop: "1px solid rgba(255, 0, 0, 0.3)",
            background: "rgba(0, 0, 0, 0.5)",
          }}
        >
          <span style={{ color: "#fff", fontSize: 14 }}>{nickname}</span>
        </div>
      </Card>
    );
  },
);

UserCam.displayName = "UserCam";
export default UserCam;
