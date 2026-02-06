import { useEffect, useMemo, useRef, useState } from "react";
import milhangjaSkill from "../../assets/milhangjaSkill.mp4";
import { useAppStore } from "../../store";

export default function PirateResult() {
  const [showText, setShowText] = useState(false);
  const [displayedText, setDisplayedText] = useState("");
  const [typingComplete, setTypingComplete] = useState(false);
  const [fixedMessage, setFixedMessage] = useState("");
  const timerRef = useRef(null);

  const pirateTargetName = useAppStore((s) => s.pirateTargetName);
  const pirateTargetUserId = useAppStore((s) => s.pirateTargetUserId);
  const userList = useAppStore((s) => s.userList);

  // 1) 현재 시점 타겟 이름 계산
  const targetName = useMemo(() => {
    if (pirateTargetName) return pirateTargetName;
    if (pirateTargetUserId && Array.isArray(userList)) {
      const found = userList.find(
        (p) => String(p.userId ?? p.id) === String(pirateTargetUserId),
      );
      return found?.nickname || found?.nickName || found?.name || "누군가";
    }
    return "누군가";
  }, [pirateTargetName, pirateTargetUserId, userList]);

  // 2) 텍스트 표시 시점에 딱 한 번만 메시지 확정
  useEffect(() => {
    if (showText && !fixedMessage) {
      setFixedMessage(
        `밀항자가 ${targetName}에게 총을 쐈습니다. 즉시 밤으로 전환됩니다.`,
      );
    }
  }, [showText, targetName, fixedMessage]);

  // 3) 2초 후 텍스트 표시
  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setShowText(true);
    }, 2000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // 4) 타이핑 애니메이션 (fixedMessage 기준)
  useEffect(() => {
    if (!showText || !fixedMessage) return;

    setDisplayedText("");
    setTypingComplete(false);

    let currentIndex = 0;
    const typingInterval = setInterval(() => {
      if (currentIndex < fixedMessage.length) {
        setDisplayedText(fixedMessage.slice(0, currentIndex + 1));
        currentIndex++;
      } else {
        clearInterval(typingInterval);
        setTypingComplete(true);
      }
    }, 80);

    return () => clearInterval(typingInterval);
  }, [showText, fixedMessage]);

  const handleVideoEnd = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setShowText(true);
  };

  /* =========================================================
     ✅ MorningStage 반응형 동일 패턴(고정 캔버스 + scale)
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
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');

        @keyframes blink {
          from, to { border-color: transparent; }
          50% { border-color: #ff3333; }
        }

        /* ✅✅✅ 동일 패턴: 바깥 래퍼(패딩 고정 + 중앙) */
        .pirate-result-viewport {
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;

          display: flex;
          justify-content: center;
          align-items: center;

          padding: ${FIXED_PADDING}px;
          overflow: visible;

          background-color: #050000;
        }

        /* ✅ 스케일된 점유 영역 */
        .pirate-result-sizer {
          width: calc(${BASE_W}px * var(--pirate-result-scale, 1));
          height: calc(${BASE_H}px * var(--pirate-result-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        /* ✅ 고정 캔버스 */
        .pirate-result-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          transform: scale(var(--pirate-result-scale, 1));
          transform-origin: center center;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          position: relative;
          overflow: visible;
        }

        .typing-text {
          font-size: 1.5rem;
          font-weight: bold;
          letter-spacing: 2px;
          white-space: nowrap;
          border-right: 3px solid #ff3333;
          animation: blink 0.5s step-end infinite;
        }
        .typing-complete {
          border-right: none;
          animation: none;
        }
      `}</style>

      <div
        ref={stageRef}
        className="pirate-result-viewport"
        style={{ ["--pirate-result-scale"]: scale }}
      >
        <div className="pirate-result-sizer">
          <div className="pirate-result-root">
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "24px",
                marginTop: "80px",
              }}
            >
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  justifyContent: "center",
                  marginBottom: "20px",
                }}
              >
                <video
                  src={milhangjaSkill}
                  style={{
                    width: "800px",
                    maxHeight: "450px",
                    objectFit: "contain",
                    border: "1px solid rgba(255, 0, 0, 0.5)",
                    boxShadow: "0 0 30px rgba(255, 0, 0, 0.3)",
                  }}
                  autoPlay
                  playsInline
                  onEnded={handleVideoEnd}
                />
              </div>

              {showText && (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px 60px",
                    border: "1px solid #ff3333",
                    boxShadow: "0 0 20px rgba(255, 0, 0, 0.2)",
                    background: "rgba(10, 0, 0, 0.9)",
                    position: "relative",
                  }}
                >
                  <div
                    className={`typing-text ${
                      typingComplete ? "typing-complete" : ""
                    }`}
                    style={{
                      color: "#ff3333",
                      fontFamily: "'Orbitron', sans-serif",
                    }}
                  >
                    {displayedText}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
