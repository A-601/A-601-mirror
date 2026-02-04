// src/pages/Lobby/stages/NightResultStage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../../../store";

import alienKillVideo from "../../../assets/alienKill.mp4";
import peacefulNightVideo from "../../../assets/peacefulNight.mp4"; // 평화로운 밤
import shieldSuccessVideo from "../../../assets/systemEngineer.mp4"; // 쉴드성공시

export default function NightResultStage() {
  const scenario = useAppStore((s) => s.nightResultScenario) || "";
  const deadUserId = useAppStore((s) => s.nightResultUserId);
  const deadUserName = useAppStore((s) => s.nightResultUserName);
  const userList = useAppStore((s) => s.userList);

  // 1) scenario 텍스트 기준 상태 판정
  const isAlienKill = useMemo(
    () => scenario.includes("사망자가 발생"),
    [scenario],
  );
  const isShieldSuccess = useMemo(() => scenario.includes("생존"), [scenario]);
  const isPeacefulNight = useMemo(
    () => !isAlienKill && !isShieldSuccess,
    [isAlienKill, isShieldSuccess],
  );

  // 2) 상황에 맞는 영상 선택
  const currentVideo = useMemo(() => {
    if (isAlienKill) return alienKillVideo;
    if (isShieldSuccess) return shieldSuccessVideo;
    return peacefulNightVideo;
  }, [isAlienKill, isShieldSuccess]);

  // 3) 텍스트 표시 여부 (평화로운 밤은 바로 표시)
  const [showText, setShowText] = useState(isPeacefulNight);
  const [displayedText, setDisplayedText] = useState("");
  const [typingComplete, setTypingComplete] = useState(false);
  const timerRef = useRef(null);

  const message = scenario || "평화로운 밤이 지나갔습니다.";

  // 영상이 있는 경우 타임아웃 처리
  useEffect(() => {
    if (!isPeacefulNight && !showText) {
      timerRef.current = setTimeout(() => {
        setShowText(true);
      }, 2000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPeacefulNight, showText]);

  // 타이핑 애니메이션
  useEffect(() => {
    if (!showText || !message) return;
    setDisplayedText("");
    setTypingComplete(false);

    let currentIndex = 0;
    const typingInterval = setInterval(() => {
      if (currentIndex < message.length) {
        setDisplayedText(message.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        clearInterval(typingInterval);
        setTypingComplete(true);
      }
    }, 80);
    return () => clearInterval(typingInterval);
  }, [showText, message]);

  const handleVideoEnd = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowText(true);
  };

  // 사망자 이름
  const deadName = useMemo(() => {
    const rawName = deadUserName;
    const rawUid = deadUserId;

    const name = String(rawName ?? "").trim();
    const uid = String(rawUid ?? "").trim();

    // 1) 서버가 name 주면 그걸 우선 사용
    if (name) return name;

    // 2) 없으면 userList에서 uid로 찾아서 nickname/name 사용
    const target = (userList || []).find(
      (u) => String(u?.userId ?? u?.id ?? "").trim() === uid,
    );
    const found =
      String(
        target?.nickname ?? target?.nickName ?? target?.name ?? "",
      ).trim() || null;

    return found;
  }, [deadUserName, deadUserId, userList]);

  // 테마 설정 (사망 시 빨간색, 그 외 파란색)
  const isRedTheme = isAlienKill;
  const themeColor = isRedTheme ? "#ff3333" : "#00f2ff";

  /* =========================================================
     ✅ MorningStage 동일 반응형(고정 캔버스 + scale)
     ========================================================= */
  const BASE_W = 1280;
  const BASE_H = 760;
  const FIXED_PADDING = 30;
  const MIN_SCALE = 0.6;

  const stageRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;

      const w = cr.width;
      const h = cr.height;

      const availW = Math.max(0, w - FIXED_PADDING * 2);
      const availH = Math.max(0, h - FIXED_PADDING * 2);

      const sByH = availH / BASE_H;
      const sByW = availW / BASE_W;

      const raw = Math.min(sByH, sByW, 1);
      const next = Math.max(raw, MIN_SCALE);

      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="fixed inset-0 z-[9999]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;800&display=swap');

        @keyframes blink {
          from, to { border-color: transparent; }
          50% { border-color: ${themeColor}; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes subtitleFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        /* ✅✅✅ 동일 패턴: viewport → sizer → root */
        .night-result-viewport {
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;

          display: flex;
          justify-content: center;
          align-items: center;

          padding: ${FIXED_PADDING}px;
          overflow: visible;

          background-color: #000;
        }

        .night-result-sizer {
          width: calc(${BASE_W}px * var(--night-result-scale, 1));
          height: calc(${BASE_H}px * var(--night-result-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .night-result-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          transform: scale(var(--night-result-scale, 1));
          transform-origin: center center;

          position: relative;
          overflow: hidden;

          display: flex;
          align-items: center;
          justify-content: center;
        }

        .typing-text {
          font-size: 1.6rem;
          font-weight: 700;
          letter-spacing: 3px;
          white-space: nowrap;
          border-right: 3px solid ${themeColor};
          animation: blink 0.6s step-end infinite;
          text-shadow: 0 0 20px ${themeColor}, 0 2px 4px rgba(0,0,0,0.8);
          font-family: 'Orbitron', 'Malgun Gothic', sans-serif;
        }
        .typing-complete { border-right: none; animation: none; }

        .status-header {
          font-family: 'Orbitron', 'Malgun Gothic', sans-serif;
          font-size: 0.75rem;
          letter-spacing: 4px;
          margin-bottom: 10px;
          color: ${themeColor};
          animation: pulse 2s infinite;
          text-shadow: 0 0 10px ${themeColor};
        }

        .dead-name { animation: fadeIn 0.8s ease-out forwards; }
        .subtitle-overlay { animation: subtitleFadeIn 0.5s ease-out forwards; }
      `}</style>

      <div
        ref={stageRef}
        className="night-result-viewport"
        style={{ ["--night-result-scale"]: scale }}
      >
        <div className="night-result-sizer">
          <div className="night-result-root">
            {/* 비디오 컨테이너(고정 캔버스 내부) */}
            <div style={{ position: "relative", width: "85%", height: "85%" }}>
              {/* 비디오 */}
              <video
                key={currentVideo}
                src={currentVideo}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                }}
                autoPlay
                playsInline
                onEnded={handleVideoEnd}
              />

              {/* 비디오 테두리 오버레이 */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  border: `2px solid ${themeColor}40`,
                  boxShadow: `inset 0 0 100px rgba(0,0,0,0.5)`,
                  pointerEvents: "none",
                }}
              />

              {/* 하단 그라데이션 오버레이 (자막 가독성용) */}
              {showText && (
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: "35%",
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.7) 40%, rgba(0,0,0,0) 100%)",
                    pointerEvents: "none",
                  }}
                />
              )}

              {/* 자막 영역 - 비디오 위에 오버레이 */}
              {showText && (
                <div
                  className="subtitle-overlay"
                  style={{
                    position: "absolute",
                    bottom: "80px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    textAlign: "center",
                    padding: "20px 40px",
                    zIndex: 10,
                  }}
                >
                  {/* 상태 헤더 (파란색 테마만) */}
                  {!isRedTheme && (
                    <div className="status-header">
                      {isShieldSuccess
                        ? "SHIELD ACTIVATED: TARGET PROTECTED"
                        : "SECURITY STATUS: SECTOR STABILIZED"}
                    </div>
                  )}

                  {/* 타이핑 텍스트 */}
                  <div
                    className={`typing-text ${typingComplete ? "typing-complete" : ""}`}
                    style={{ color: themeColor }}
                  >
                    {displayedText}
                  </div>

                  {/* 사망자 이름 (사망 시에만) */}
                  {isRedTheme && deadName && typingComplete && (
                    <div
                      className="dead-name"
                      style={{
                        marginTop: "15px",
                        fontSize: "1.8rem",
                        fontWeight: "bold",
                        color: "#ff0000",
                        fontFamily: "'Orbitron', sans-serif",
                        textShadow:
                          "0 0 20px rgba(255, 0, 0, 0.8), 0 2px 4px rgba(0,0,0,0.8)",
                      }}
                    >
                      사망자: {deadName}
                    </div>
                  )}
                </div>
              )}

              {/* 모서리 장식 */}
              <div
                style={{
                  position: "absolute",
                  top: "20px",
                  left: "20px",
                  width: "50px",
                  height: "50px",
                  borderTop: `2px solid ${themeColor}`,
                  borderLeft: `2px solid ${themeColor}`,
                  opacity: 0.6,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "20px",
                  right: "20px",
                  width: "50px",
                  height: "50px",
                  borderTop: `2px solid ${themeColor}`,
                  borderRight: `2px solid ${themeColor}`,
                  opacity: 0.6,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: "20px",
                  left: "20px",
                  width: "50px",
                  height: "50px",
                  borderBottom: `2px solid ${themeColor}`,
                  borderLeft: `2px solid ${themeColor}`,
                  opacity: 0.6,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: "20px",
                  right: "20px",
                  width: "50px",
                  height: "50px",
                  borderBottom: `2px solid ${themeColor}`,
                  borderRight: `2px solid ${themeColor}`,
                  opacity: 0.6,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
