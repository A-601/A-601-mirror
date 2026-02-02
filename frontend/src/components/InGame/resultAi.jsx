// src/components/InGame/resultAi.jsx
import { useEffect, useMemo, useState } from "react";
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
  const eliminatedNickname = judgeResult?.eliminatedUser?.nickname;
  const executionUser = String(judgeResult?.executionUser ?? "").trim();
  const summary = Array.isArray(judgeResult?.summary)
    ? judgeResult.summary
    : [];

  const titleName = useMemo(() => {
    if (eliminatedNickname) return eliminatedNickname;
    if (executionUser) return executionUser;
    return "알 수 없는 플레이어";
  }, [eliminatedNickname, executionUser]);

  // 로그 ID 생성 (컴포넌트 마운트 시 1회만)
  const [logId] = useState(() =>
    Math.random().toString(36).slice(2, 7).toUpperCase()
  );

  // 요약을 하나의 문자열로 합치기
  const summaryText = summary.length > 0
    ? summary.map(item => String(item ?? "").trim()).join(" ")
    : "AI 분석 데이터가 부족합니다.";

  // =========================
  // Loading State
  // =========================
  if (!judgeResult) {
    return (
      <div style={containerStyle}>
        <style>{animationStyles}</style>
        <div style={verdictContainerStyle}>
          <div style={topLineStyle} />
          <div style={{ fontSize: '1.2rem', letterSpacing: '10px', color: '#880000', textTransform: 'uppercase' }}>
            Processing...
          </div>
          <div style={{ fontSize: '1.5rem', color: '#ffffff', textShadow: '0 0 5px #ff0000', marginTop: '20px' }}>
            AI 판결 분석 중
          </div>
          <div style={bottomLineStyle} />
        </div>
      </div>
    );
  }

  // =========================
  // Render
  // =========================
  return (
    <div style={containerStyle}>
      <style>{animationStyles}</style>

      {/* 상단 판결 컨테이너 */}
      <div style={verdictContainerStyle}>

        <div style={topLineStyle} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={systemMsgStyle}>
            Analysis Complete // Execution Authorized
          </div>

          <div style={verdictLabelStyle}>
            최종 제거 대상 확정
          </div>

          <div style={targetNameStyle}>
            PLAYER: {titleName}
          </div>

          <div style={warningFooterStyle}>
            SYSTEM_STATUS: TARGET_LOCKED
          </div>
        </div>

        <div style={bottomLineStyle} />
      </div>

      {/* AI 판결 근거 컨테이너 */}
      {showSummary && (
        <div style={reasonContainerStyle}>
          {/* 스캔 라인 */}
          <div style={scanLineStyle} />

          <div style={reasonHeaderStyle}>
            <span>[LOG_ID: AI-{logId}]</span>
            <span>JUDGEMENT_REASON_V2.0</span>
          </div>

          {/* 상단 태그 */}
          <span style={analysisTagStyle}>[ 분석결과 ]</span>
                  
          <div style={{ marginBottom: '10px' }}></div>
          
          <span style={typingTextStyle}>
            {summaryText}
          </span>
        </div>
      )}
    </div>
  );
}

// =========================
// Styles
// =========================
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '20px',
  fontFamily: "'Courier New', monospace",
  color: '#ff0000',
  marginTop: '80px',
  padding: '40px',
  background: 'rgba(10, 0, 0, 0.95)',
  boxShadow: '0 0 30px rgba(255, 0, 0, 0.2)',
};

const verdictContainerStyle = {
  width: '900px',
  textAlign: 'center',
  position: 'relative',
  padding: '40px 0',
};

const topLineStyle = {
  width: '100%',
  height: '2px',
  background: 'linear-gradient(90deg, transparent, #ff0000, transparent)',
  boxShadow: '0 0 15px #ff0000',
  position: 'absolute',
  left: 0,
  top: 0,
};

const bottomLineStyle = {
  width: '100%',
  height: '2px',
  background: 'linear-gradient(90deg, transparent, #ff0000, transparent)',
  boxShadow: '0 0 15px #ff0000',
  position: 'absolute',
  left: 0,
  bottom: 0,
};

const systemMsgStyle = {
  fontSize: '1.2rem',
  letterSpacing: '10px',
  marginBottom: '20px',
  color: '#880000',
  textTransform: 'uppercase',
};

const verdictLabelStyle = {
  fontSize: '1.5rem',
  marginBottom: '10px',
  color: '#ffffff',
  textShadow: '0 0 5px #ff0000',
};

const targetNameStyle = {
  fontSize: '4rem',
  fontWeight: 900,
  textTransform: 'uppercase',
  color: '#ff0000',
  textShadow: '0 0 20px #ff0000, 0 0 50px #ff0000',
  margin: '15px 0',
  animation: 'glitch-blink 0.4s step-end infinite',
};

const warningFooterStyle = {
  marginTop: '20px',
  fontSize: '1rem',
  color: '#440000',
  letterSpacing: '5px',
};

const reasonContainerStyle = {
  width: '800px',
  background: 'rgba(20, 0, 0, 0.6)',
  border: '1px solid rgba(255, 0, 0, 0.3)',
  borderRadius: '4px',
  padding: '25px',
  position: 'relative',
  boxShadow: 'inset 0 0 20px rgba(255, 0, 0, 0.1)',
  overflow: 'hidden',
  animation: 'fadeIn 1.5s ease-out',
};

const scanLineStyle = {
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  height: '2px',
  background: 'rgba(255, 0, 0, 0.2)',
  boxShadow: '0 0 10px #ff0000',
  animation: 'scan 4s linear infinite',
};

const reasonHeaderStyle = {
  fontSize: '0.9rem',
  color: '#ff0000',
  opacity: 0.7,
  borderBottom: '1px solid rgba(255, 0, 0, 0.2)',
  paddingBottom: '10px',
  marginBottom: '20px',
  display: 'flex',
  justifyContent: 'space-between',
};

const reasonContentStyle = {
  fontSize: '1.1rem',
  lineHeight: 1.8,
  color: '#ffcccc',
  textAlign: 'left',
  wordBreak: 'keep-all',
};

const analysisTagStyle = {
  display: 'inline-block',
  padding: '2px 8px',
  background: 'rgba(255, 0, 0, 0.2)',
  fontSize: '0.8rem',
  marginRight: '10px',
  borderRadius: '2px',
  verticalAlign: 'middle',
};

const typingTextStyle = {
  borderRight: '2px solid #ff0000',
  animation: 'caret 0.8s infinite',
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
