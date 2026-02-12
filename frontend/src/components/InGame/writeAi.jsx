// src/components/InGame/WriteAi.jsx
import { useEffect, useState } from "react";

// 배경 이미지 임포트
import AiImg from "../../assets/ai_pulse.webp";

export default function WriteAi() {
  const [text, setText] = useState("");

  // 타이머 만료 시 AiContainer가 읽을 수 있도록 계속 저장
  useEffect(() => {
    sessionStorage.setItem("writeText", text);
  }, [text]);

  // 스타일 정의
  const cardStyle = {
    width: "950px",
    height: "620px",
    border: "2px solid rgba(255, 60, 60, 0.7)",
    background: "rgba(10, 0, 0, 0.92)",
    padding: "32px",
    display: "flex",
    flexDirection: "column",
    boxShadow:
      "0 0 30px rgba(255, 0, 0, 0.25), inset 0 0 40px rgba(0,0,0,0.6)",
    fontFamily: "'Orbitron', sans-serif",
    color: "#ffffff",
    position: "relative",
    overflow: "hidden",
  };

  const headerStyle = {
    fontSize: "1.8rem",
    fontWeight: "800",
    borderBottom: "2px solid rgba(255, 60, 60, 0.6)",
    paddingBottom: "14px",
    marginBottom: "22px",
    display: "flex",
    justifyContent: "space-between",
    color: "#ffffff",
    textShadow:
      "0 0 10px rgba(255, 80, 80, 0.9), 0 0 25px rgba(255, 0, 0, 0.5)",
    position: "relative",
    zIndex: 1,
  };

  const textareaStyle = {
    flexGrow: 1,
    background: "rgba(0, 0, 0, 0.5)",
    border: "1px solid rgba(255, 60, 60, 0.4)",
    color: "#ffffff",
    fontSize: "1.35rem",
    fontWeight: 700,
    lineHeight: "1.7",
    padding: "22px",
    resize: "none",
    outline: "none",
    fontFamily: "'Noto Sans KR', 'Orbitron', sans-serif",
    textShadow:
      "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
    position: "relative",
    zIndex: 1,
  };

  return (
    <div style={cardStyle}>
      {/* 회전하는 배경 이미지 추가 */}
      <img
        src={AiImg}
        alt="AI background"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "120%", // 회전 반경 고려
          height: "auto",
          opacity: 0.15,
          pointerEvents: "none",
          zIndex: 0,
          filter: "grayscale(1) contrast(1.2) blur(2px)",
          animation: "spinRight 20s linear infinite", // 오른쪽으로 회전
        }}
      />

      {/* 폰트 및 애니메이션 정의 */}
      <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
                @keyframes spinRight {
                    from {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                }
                .writeai-textarea::placeholder {
                    font-family: 'Orbitron', sans-serif;
                    color: rgba(255, 120, 120, 0.5);
                    text-shadow: 0 0 6px rgba(255, 0, 0, 0.3);
                }
            `}</style>

      {/* 헤더 */}
      <div style={headerStyle}>
        <span>[ 텍스트 탄원 ]</span>
        <span>TYPE: TXT</span>
      </div>

      {/* 설명 */}
      <p
        style={{
          fontSize: "1.15rem",
          marginBottom: "16px",
          position: "relative",
          zIndex: 1,
          color: "rgba(255, 200, 200, 0.85)",
          textShadow: "0 0 6px rgba(255, 0, 0, 0.3)",
        }}
      >
        논리적 결백을 텍스트로 증명하십시오.
      </p>

      {/* 텍스트 입력 영역 */}
      <textarea
        className="writeai-textarea"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="결백의 근거를 입력하세요..."
        style={textareaStyle}
      />

      {/* 상태 표시 */}
      <div
        style={{
          fontSize: "1rem",
          color: "rgba(255, 120, 120, 0.7)",
          marginTop: "10px",
          position: "relative",
          zIndex: 1,
          textShadow: "0 0 6px rgba(255, 0, 0, 0.3)",
        }}
      >
        AI 분석기 대기 중...
      </div>
    </div>
  );
}
