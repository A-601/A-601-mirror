// src/components/InGame/speakAi.jsx
import { useCallback, useEffect, useState } from "react";
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

import AiImg from "../../assets/ai_pulse.webp";

export default function SpeakAi() {
  const [isListening, setIsListening] = useState(false);

  const {
    transcript,
    resetTranscript,
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
  } = useSpeechRecognition();

  useEffect(() => {
    sessionStorage.setItem("speakText", (transcript || "").trim());
  }, [transcript]);

  const startAutoListening = useCallback(async () => {
    if (!browserSupportsSpeechRecognition) return;
    if (!isMicrophoneAvailable) return;

    resetTranscript();
    try {
      await SpeechRecognition.startListening({
        continuous: true,
        language: "ko-KR",
      });
      setIsListening(true);
    } catch (e) {
      console.error("[STT] startListening failed:", e);
    }
  }, [
    browserSupportsSpeechRecognition,
    isMicrophoneAvailable,
    resetTranscript,
  ]);

  useEffect(() => {
    startAutoListening();
    return () => {
      SpeechRecognition.stopListening();
      setIsListening(false);
    };
  }, [startAutoListening]);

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

  const voiceAreaStyle = {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    border: "1px dashed rgba(255, 60, 60, 0.35)",
    marginBottom: "10px",
    position: "relative",
    zIndex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    backdropFilter: "blur(2px)",
  };

  const barStyle = (delay) => ({
    width: "6px",
    background:
      "linear-gradient(to top, #ff0000, #ff6666, #ffffff)",
    boxShadow: "0 0 8px rgba(255, 0, 0, 0.6)",
    animation: "wave 1s ease-in-out infinite",
    animationDelay: delay,
  });

  return (
    <div style={cardStyle}>
      {/* 배경 이미지 추가 */}
      <img
        src={AiImg}
        alt="AI background"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "120%",
          height: "auto",
          opacity: 0.15,
          pointerEvents: "none",
          zIndex: 0,
          filter: "grayscale(1) contrast(1.2) blur(2px)",
          animation: "spinRight 20s linear infinite",
        }}
      />

      <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
                @keyframes wave {
                    0%, 100% { height: 10px; }
                    50% { height: 50px; }
                }
                @keyframes spinRight {
                    from {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                }
            `}</style>

      <div style={headerStyle}>
        <span>[ 음성 증언 ]</span>
        <span>TYPE: AUDIO</span>
      </div>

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
        목소리의 파형을 통해 진실을 분석합니다.
      </p>

      <div style={voiceAreaStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            height: "80px",
          }}
        >
          <div style={barStyle("0.1s")} />
          <div style={barStyle("0.3s")} />
          <div style={barStyle("0.2s")} />
          <div style={barStyle("0.4s")} />
          <div style={barStyle("0.1s")} />
          <div style={barStyle("0.5s")} />
        </div>
        <span
          style={{
            marginTop: "20px",
            fontSize: "1.3rem",
            color: "#ffffff",
            textShadow:
              "0 0 10px rgba(255, 80, 80, 0.9), 0 0 25px rgba(255, 0, 0, 0.5)",
            letterSpacing: "3px",
          }}
        >
          {isListening ? "RECORDING..." : "WAITING..."}
        </span>

        {transcript && (
          <div
            style={{
              marginTop: "15px",
              padding: "12px",
              fontSize: "1.35rem",
              fontWeight: 700,
              lineHeight: "1.7",
              color: "#ffffff",
              textShadow:
                "0 0 8px rgba(255, 80, 80, 0.8), 0 0 20px rgba(255, 0, 0, 0.4)",
              maxHeight: "160px",
              overflow: "auto",
              textAlign: "center",
              fontFamily: "'Noto Sans KR', sans-serif",
            }}
          >
            {transcript}
          </div>
        )}
      </div>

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
        주파수 변동성 감지 모드 활성
      </div>
    </div>
  );
}
