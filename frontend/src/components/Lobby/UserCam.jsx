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

  // 추가: 클릭(pressed) 효과 - 기존 로직 불변, UI만
  pressed: {
    transform: "scale(0.96) translateY(2px)", // 더 많이 눌리는 느낌
    filter: "brightness(0.85) saturate(1.35) contrast(1.1)",
    boxShadow:
      "0 0 0 1px rgba(255,255,255,0.10), " +
      "0 10px 30px rgba(0,0,0,0.55), " + // 깊은 그림자
      "0 0 85px rgba(255, 0, 0, 0.45), " + // 바깥 글로우 강화
      "inset 0 0 40px rgba(255,255,255,0.10)", // 안쪽 라이트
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

  // SYSTEM_ENGINEER 선택 타겟(진한 파란 glow)
  securityPicked: {
    border: "4px solid rgba(0, 110, 255, 1)", // 더 진한 블루
    boxShadow:
      "0 0 26px rgba(0, 110, 255, 0.95), " + // 1차 글로우(작고 진하게)
      "0 0 90px rgba(0, 110, 255, 0.85), " + // 2차 글로우(크고 강하게)
      "inset 0 0 140px rgba(0, 110, 255, 0.38)", // 내부 발광 강화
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

  // ✅✅ 동료 외계인 표시(기존 기능 손대지 않고 “추가”만)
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
    isAlienPicked = false,

    disableCursor = false,
    onClick,

    // ✅ CCTV 결과 표시용
    showCctvResult = false,
    cctvIsAlien = false,

    // ✅✅ 동료 외계인 표시용
    isAllyAlien = false,

    // ✅✅ 추가: SYSTEM_ENGINEER 선택 하이라이트
    isSecurityPicked = false,
  }) => {
    const { styles, cx } = useStyles();

    // ✅✅ FIX: hook은 컴포넌트 내부에서 호출해야 함
    const userList = useAppStore((s) => s.userList);

    const videoRef = useRef(null);

    // ✅✅ 추가: 클릭(pressed) 상태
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

    /* ===== profile image (GAME_STATUS.userList.image 기반) ===== */
    const profileImageId = useMemo(() => {
      const identity = String(participant?.identity ?? "").trim(); // "Player1"
      if (!identity) return 1;

      // 1) 현재 서버 구조: nickName === identity
      let u = (userList || []).find(
        (x) => String(x?.nickName ?? "").trim() === identity,
      );

      // 2) 안전망: 혹시 identity가 userId로 오는 케이스 대비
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

    /* ===== CCTV result image ===== */
    const cctvResultSrc = useMemo(
      () => (showCctvResult ? getCctvResultImage(cctvIsAlien) : null),
      [showCctvResult, cctvIsAlien],
    );

    // ✅✅ pressed 타이머 정리(언마운트 안전)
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

      // ✅✅ "클릭한 듯" 효과: 기존 onClick 호출 전에 짧게 눌림 애니메이션
      setIsPressed(true);
      if (pressedTimerRef.current) clearTimeout(pressedTimerRef.current);
      pressedTimerRef.current = setTimeout(() => {
        setIsPressed(false);
      }, 140);

      onClick?.();
    }, [disableCursor, onClick]);

    /* =========================
     * Video attach / detach
     * ========================= */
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

      // ✅ CCTV 결과 표시 중 → 카메라 완전히 제거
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

    return (
      <Card
        className={cx(
          !disableCursor && "cursor-target",
          styles.root,
          disableCursor && styles.disabled,
          isReady && styles.ready,
          isSelected && styles.selected,
          // ✅✅ 추가(기존 로직 유지): SYSTEM_ENGINEER 선택 glow
          isSecurityPicked && styles.securityPicked,
          // ✅✅ 추가(기존 로직 유지): 클릭 pressed 효과
          !disableCursor && isPressed && styles.pressed,
          isSpeaking && styles.speaking,
          isAlienPicked && styles.alienPicked,
          // ✅ 동료 외계인 표시(기존 기능 보존)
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
        {/* =========================
         * Video / Image Area
         * ========================= */}
        <div
          style={{
            flex: 1,
            position: "relative",
            overflow: "hidden",
            background: "linear-gradient(135deg, #0f0f1a 0%, #1a1a2e 100%)",
          }}
        >
          {/* ✅ CCTV 결과 이미지 (최우선) */}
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

          {/* ✅ 정상 비디오 */}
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

          {/* ✅ 비디오 꺼짐 → 프로필 */}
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

          {/* 카메라 상태 아이콘 */}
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

          {/* 로컬 표시 */}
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

          {/* READY */}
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

          {/* ✅✅ 동료 외계인 배지 (기존 UI에 영향 최소: bottom-right) */}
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

          {/* 선택 완료 */}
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

          {/* (선택) 마이크 음소거 표시 - 필요하면 여기 UI 추가 가능 */}
          {/* isAudioMuted 값은 그대로 살아있음 */}
        </div>

        {/* =========================
         * Footer
         * ========================= */}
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
