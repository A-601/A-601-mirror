// src/components/InGame/resultAi.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../../store";

export default function ResultAi() {
  const judgeResult = useAppStore((s) => s.judgeResult);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    if (!judgeResult) return;
    const timer = setTimeout(() => setShowSummary(true), 3000);
    return () => {
      clearTimeout(timer);
      setShowSummary(false);
    };
  }, [judgeResult]);

  // =========================
  // Data Normalize
  // =========================
  const eliminatedNickname = judgeResult?.eliminatedUserNickname;
  const executionUser = String(judgeResult?.executionUser ?? "").trim();
  const summary = Array.isArray(judgeResult?.summary)
    ? judgeResult.summary
    : [];

  const titleName = useMemo(() => {
    if (eliminatedNickname) return eliminatedNickname;
    if (executionUser) return executionUser;
    return "알 수 없는 플레이어";
  }, [eliminatedNickname, executionUser]);

  const [logId] = useState(() =>
    Math.random().toString(36).slice(2, 7).toUpperCase(),
  );

  const summaryText =
    summary.length > 0
      ? summary.map((item) => String(item ?? "").trim()).join(" ")
      : "AI 분석 데이터가 부족합니다.";

  /* =========================================================
     ✅ Morning/Night/AiStage/WaitingAi와 동일 반응형(고정 캔버스 + 스케일)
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

  // =========================
  // Loading State
  // =========================
  if (!judgeResult) {
    return (
      <div
        className="fixed inset-0 z-[9999]"
        style={{ background: "transparent" }}
      >
        <style>{animationStyles}</style>
        <style>{`
          .resultai-viewport {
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
          .resultai-sizer {
            width: calc(${BASE_W}px * var(--resultai-scale, 1));
            height: calc(${BASE_H}px * var(--resultai-scale, 1));
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
          }
          .resultai-root {
            width: ${BASE_W}px;
            height: ${BASE_H}px;
            transform: scale(var(--resultai-scale, 1));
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
          className="resultai-viewport"
          style={{ ["--resultai-scale"]: scale }}
        >
          <div className="resultai-sizer">
            <div className="resultai-root">
              <div style={containerStyle}>
                <div style={verdictContainerStyle}>
                  <div style={topLineStyle} />
                  <div
                    style={{
                      fontSize: "1.2rem",
                      letterSpacing: "10px",
                      color: "#880000",
                      textTransform: "uppercase",
                    }}
                  >
                    Processing...
                  </div>
                  <div
                    style={{
                      fontSize: "1.5rem",
                      color: "#ffffff",
                      textShadow: "0 0 5px #ff0000",
                      marginTop: "20px",
                    }}
                  >
                    AI 판결 분석 중
                  </div>
                  <div style={bottomLineStyle} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================
  // Render
  // =========================
  return (
    <div
      className="fixed inset-0 z-[9999]"
      style={{ background: "transparent" }}
    >
      <style>{animationStyles}</style>

      <style>{`
        .resultai-viewport {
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

        .resultai-sizer {
          width: calc(${BASE_W}px * var(--resultai-scale, 1));
          height: calc(${BASE_H}px * var(--resultai-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .resultai-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          transform: scale(var(--resultai-scale, 1));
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
        className="resultai-viewport"
        style={{ ["--resultai-scale"]: scale }}
      >
        <div className="resultai-sizer">
          <div className="resultai-root">
            <div style={containerStyle}>
              {/* 상단 판결 컨테이너 */}
              <div style={verdictContainerStyle}>
                <div style={topLineStyle} />

                <div style={{ position: "relative", zIndex: 1 }}>
                  <div style={systemMsgStyle}>
                    Analysis Complete // Execution Authorized
                  </div>

                  <div style={verdictLabelStyle}>최종 제거 대상 확정</div>

                  <div style={targetNameStyle}>DEAD: {titleName}</div>

                  <div style={warningFooterStyle}>
                    SYSTEM_STATUS: TARGET_LOCKED
                  </div>
                </div>

                <div style={bottomLineStyle} />
              </div>

              {/* AI 판결 근거 컨테이너 */}
              {showSummary && (
                <div style={reasonContainerStyle}>
                  <div style={scanLineStyle} />

                  <div style={reasonHeaderStyle}>
                    <span>[LOG_ID: AI-{logId}]</span>
                    <span>JUDGEMENT_REASON_V2.0</span>
                  </div>

                  <span style={analysisTagStyle}>[ 분석결과 ]</span>

                  <div style={{ marginBottom: "10px" }} />

                  {/* ✅ 기존 reasonContentStyle은 미사용이었는데,
                      타이핑 텍스트가 줄바꿈/가독성 떨어질 수 있어서,
                      원하면 아래 span에 reasonContentStyle을 병합해도 됨. */}
                  <span style={typingTextStyle}>{summaryText}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================
// Styles
// =========================
const containerStyle = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "30px",
  fontFamily: "'Courier New', monospace",
  color: "#ff0000",
  marginTop: "40px",
  padding: "50px 60px",
  background: "rgba(10, 0, 0, 0.95)",
  boxShadow: "0 0 40px rgba(255, 0, 0, 0.25)",
};

const verdictContainerStyle = {
  width: "1050px",
  textAlign: "center",
  position: "relative",
  padding: "50px 0",
};

const topLineStyle = {
  width: "100%",
  height: "2px",
  background: "linear-gradient(90deg, transparent, #ff0000, transparent)",
  boxShadow: "0 0 15px #ff0000",
  position: "absolute",
  left: 0,
  top: 0,
};

const bottomLineStyle = {
  width: "100%",
  height: "2px",
  background: "linear-gradient(90deg, transparent, #ff0000, transparent)",
  boxShadow: "0 0 15px #ff0000",
  position: "absolute",
  left: 0,
  bottom: 0,
};

const systemMsgStyle = {
  fontSize: "1.4rem",
  letterSpacing: "10px",
  marginBottom: "24px",
  color: "#aa3333",
  textShadow: "0 0 6px rgba(255, 0, 0, 0.3)",
  textTransform: "uppercase",
};

const verdictLabelStyle = {
  fontSize: "1.8rem",
  fontWeight: 700,
  marginBottom: "12px",
  color: "#ffffff",
  textShadow: "0 0 10px rgba(255, 80, 80, 0.9), 0 0 25px rgba(255, 0, 0, 0.5)",
};

const targetNameStyle = {
  fontSize: "4.5rem",
  fontWeight: 900,
  textTransform: "uppercase",
  color: "#ff0000",
  textShadow: "0 0 20px #ff0000, 0 0 50px #ff0000",
  margin: "18px 0",
  animation: "glitch-blink 0.4s step-end infinite",
};

const warningFooterStyle = {
  marginTop: "24px",
  fontSize: "1.1rem",
  color: "#663333",
  textShadow: "0 0 4px rgba(255, 0, 0, 0.2)",
  letterSpacing: "5px",
};

const reasonContainerStyle = {
  width: "1050px",
  background: "rgba(20, 0, 0, 0.6)",
  border: "1px solid rgba(255, 0, 0, 0.3)",
  borderRadius: "4px",
  padding: "35px",
  position: "relative",
  boxShadow: "inset 0 0 20px rgba(255, 0, 0, 0.1)",
  overflow: "hidden",
  animation: "fadeIn 1.5s ease-out",
};

const scanLineStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  width: "100%",
  height: "2px",
  background: "rgba(255, 0, 0, 0.2)",
  boxShadow: "0 0 10px #ff0000",
  animation: "scan 4s linear infinite",
};

const reasonHeaderStyle = {
  fontSize: "1.05rem",
  color: "rgba(255, 120, 120, 0.8)",
  textShadow: "0 0 6px rgba(255, 0, 0, 0.3)",
  borderBottom: "1px solid rgba(255, 0, 0, 0.25)",
  paddingBottom: "12px",
  marginBottom: "20px",
  display: "flex",
  justifyContent: "space-between",
};

const reasonContentStyle = {
  fontSize: "1.3rem",
  lineHeight: 1.8,
  color: "#ffffff",
  textShadow:
    "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
  textAlign: "left",
  wordBreak: "keep-all",
};

const analysisTagStyle = {
  display: "inline-block",
  padding: "6px 16px",
  background: "rgba(255, 0, 0, 0.25)",
  border: "1px solid rgba(255, 60, 60, 0.4)",
  fontSize: "1.15rem",
  fontWeight: "bold",
  color: "#ffffff",
  textShadow:
    "0 0 8px rgba(255, 80, 80, 0.9), 0 0 20px rgba(255, 0, 0, 0.5)",
  marginRight: "10px",
  borderRadius: "2px",
  verticalAlign: "middle",
};

const typingTextStyle = {
  fontSize: "1.5rem",
  fontWeight: 800,
  lineHeight: 1.8,
  color: "#ffffff",
  textShadow:
    "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
  borderRight: "2px solid #ff0000",
  animation: "caret 0.8s infinite",
  wordBreak: "keep-all",
};

const animationStyles = `
  @keyframes pulse {
    0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.5; }
    50% { transform: translate(-50%, -50%) scale(1.08); opacity: 0.7; }
  }

  @keyframes glitch-blink {
    0%, 100% { opacity: 1; transform: skew(0deg); }
    50% { opacity: 0.2; transform: skew(2deg); filter: blur(2px); }
    55% { opacity: 1; transform: skew(-2deg); }
  }
  @keyframes scan {
    0% { top: 0%; }
    100% { top: 100%; }
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes caret {
    50% { border-color: transparent; }
  }
`;
