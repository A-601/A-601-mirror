// src/components/InGame/waitingAi.jsx
import { useEffect, useRef, useState } from "react";

export default function WaitingAi() {
  const [logIndex, setLogIndex] = useState(0);

  const logs = [
    "> 변론 데이터 수신 완료...",
    "> 논리 구조 분석 중...",
    "> 감정 패턴 스캔 중...",
    "> 진술 일관성 검증...",
    "> AI 판결 연산 진행 중...",
  ];

  useEffect(() => {
    if (logIndex < logs.length) {
      const timer = setTimeout(() => {
        setLogIndex((prev) => prev + 1);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [logIndex, logs.length]);

  /* =========================================================
     ✅ Morning/Night/AiStage와 동일한 “고정 캔버스 + 스케일” 반응형
     - 기존: 800x500 fixed 중앙
     - 변경: fixed는 유지하되, 내부를 "고정 캔버스"로 두고 scale 적용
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

  // ✅ 기존 스타일(내용) 그대로, “고정 캔버스 안에서” 표현되게만 조정
  // - containerStyle에서 width/height는 그대로 800/500 유지
  // - 다만 fixed 중앙정렬은 바깥 viewport가 담당하므로 containerStyle에서 fixed 제거
  const containerStyle = {
    width: "950px",
    height: "620px",
    border: "2px solid rgba(255, 60, 60, 0.7)",
    background: "rgba(10, 0, 0, 0.95)",
    zIndex: 9999,
    overflow: "hidden",
    fontFamily: "'Courier New', monospace",
    color: "#ff0000",
    boxShadow: "0 0 40px rgba(255, 0, 0, 0.3), inset 0 0 40px rgba(0,0,0,0.6)",
    position: "relative",
  };

  const scanLineStyle = {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "3px",
    background: "linear-gradient(to right, transparent, #ff0000, transparent)",
    animation: "scanMove 2s linear infinite",
  };

  const gridStyle = {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundImage: `
      linear-gradient(rgba(255, 0, 0, 0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 0, 0, 0.03) 1px, transparent 1px)
    `,
    backgroundSize: "30px 30px",
    pointerEvents: "none",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    padding: "18px 28px",
    borderBottom: "2px solid rgba(255, 60, 60, 0.4)",
    fontSize: "1.15rem",
    fontWeight: "bold",
    color: "#ffffff",
    textShadow: "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
  };

  const analysisBoxStyle = {
    height: "360px",
    margin: "24px 28px",
    padding: "24px",
    border: "1px dashed rgba(255, 60, 60, 0.35)",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    display: "flex",
    flexDirection: "column",
    gap: "14px",
    overflow: "hidden",
  };

  const logStyle = {
    fontSize: "1.15rem",
    fontWeight: 700,
    color: "#ffffff",
    textShadow: "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
    opacity: 0.9,
    animation: "typeIn 0.3s ease-out forwards",
  };

  const verdictStyle = {
    textAlign: "center",
    padding: "24px",
    borderTop: "2px solid rgba(255, 60, 60, 0.4)",
  };

  const verdictTextStyle = {
    fontSize: "2rem",
    fontWeight: 800,
    color: "#ffffff",
    animation: "pulse 1.5s infinite",
    textShadow: "0 0 12px rgba(255, 80, 80, 0.9), 0 0 30px rgba(255, 0, 0, 0.6)",
  };

  return (
    <div
      className="fixed inset-0 z-[9999]"
      style={{ backgroundColor: "transparent" }}
    >
      <style>{`
        @keyframes scanMove {
          0% { top: 0; }
          100% { top: 100%; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        @keyframes typeIn {
          from { opacity: 0; transform: translateX(-15px); }
          to { opacity: 0.9; transform: translateX(0); }
        }

        /* ✅✅✅ 동일 패턴: 바깥 래퍼(패딩 고정 + 중앙) */
        .waitingai-viewport {
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;

          display: flex;
          justify-content: center;
          align-items: center;

          padding: ${FIXED_PADDING}px;
          overflow: visible;
        }

        /* ✅ 스케일된 실제 점유 영역 */
        .waitingai-sizer {
          width: calc(${BASE_W}px * var(--waitingai-scale, 1));
          height: calc(${BASE_H}px * var(--waitingai-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        /* ✅ 고정 캔버스 */
        .waitingai-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          transform: scale(var(--waitingai-scale, 1));
          transform-origin: center center;

          display: flex;
          align-items: center;
          justify-content: center;

          position: relative;
          overflow: visible;
        }
      `}</style>

      <div
        ref={stageRef}
        className="waitingai-viewport"
        style={{ ["--waitingai-scale"]: scale }}
      >
        <div className="waitingai-sizer">
          <div className="waitingai-root">
            <div style={containerStyle}>
              <div style={scanLineStyle} />
              <div style={gridStyle} />

              <div style={headerStyle}>
                <span>SYSTEM: AI_JUDGE_V4.2</span>
                <span>STATUS: FINALIZING...</span>
              </div>

              <div style={analysisBoxStyle}>
                {logs.slice(0, logIndex).map((log, idx) => (
                  <div key={idx} style={logStyle}>
                    {log}
                  </div>
                ))}
              </div>

              <div style={verdictStyle}>
                <div style={verdictTextStyle}>[ FINAL ANALYZING... ]</div>
                <div
                  style={{
                    fontSize: "1.1rem",
                    marginTop: "12px",
                    color: "rgba(255, 200, 200, 0.8)",
                    textShadow: "0 0 6px rgba(255, 0, 0, 0.3)",
                  }}
                >
                  AI 심판이 최종 판결을 내리고 있습니다
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
