import { useCallback, useEffect, useState } from "react";
import SpeechRecognition from "react-speech-recognition";
import { message } from "antd";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMicrophone } from '@fortawesome/free-solid-svg-icons';
import { faKeyboard } from '@fortawesome/free-regular-svg-icons';

import { gameService } from "../../../api/services/game.service";
import { useAppStore } from "../../../store";

import ResultAi from "../../../components/InGame/resultAi";
import SpeakAi from "../../../components/InGame/speakAi";
import Timer from "../../../components/InGame/Timer";
import WaitingAi from "../../../components/InGame/waitingAi";
import WriteAi from "../../../components/InGame/writeAi";

export default function AiStage() {
  const [view, setView] = useState("main");

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);
  const currentTurn = useAppStore((s) => s.currentTurn);
  const roomId = useAppStore((s) => s.roomId);
  const judgeResult = useAppStore((s) => s.judgeResult);

  useEffect(() => {
    if (judgeResult) {
      const timer = setTimeout(() => setView("result"), 0);
      return () => clearTimeout(timer);
    }
  }, [judgeResult]);

  const handleExpire = useCallback(async () => {
    if (view === "waiting" || view === "result") return;

    try {
      SpeechRecognition.stopListening();
    } catch { /* ignore */ }

    const writeText = (sessionStorage.getItem("writeText") || "").trim();
    const speakText = (sessionStorage.getItem("speakText") || "").trim();
    const defenseText =
      view === "speak" ? speakText || "변론 없음" :
      view === "write" ? writeText || "변론 없음" :
      writeText || speakText || "변론 없음";
          
    if (roomId && currentTurn) {
      const res = await gameService.submitDefense(roomId, currentTurn, defenseText);
      if (!res?.success) {
        message.error(res?.error ?? "제출 실패");
      }
    }
    setView("waiting");
  }, [view, currentTurn, roomId]);

  // SF 버튼 스타일 (Orbitron 적용, 네온 제거)
  const sfButtonStyle = {
    position: 'relative',
    width: '360px',
    height: '180px',
    background: 'rgba(20, 0, 0, 0.8)',
    border: '1px solid #880000',
    color: '#ff0000',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    transition: '0.3s',
    fontFamily: "'Orbitron', sans-serif",
  };

  // 텍스트 스타일 (네온 효과 삭제)
  const orbitronTextStyle = {
    fontSize: '1.8rem',
    fontWeight: '700',
    letterSpacing: '2px',
    textShadow: '0 0 10px rgba(255, 0, 0, 0.7)',
    // textShadow 제거됨
  };



  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ backgroundColor: '#0a0000' }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
      `}</style>

      {view !== "waiting" && view !== "result" && (
        <div style={{ textAlign: 'center', marginTop: '80px', marginBottom: '20px' }}>
          <div style={{
            fontSize: '3.5rem',
            fontWeight: 'bold',
            border: '2px solid #ff0000',
            padding: '5px 30px',
            background: 'rgba(255, 0, 0, 0.1)',
            marginBottom: '15px',
            display: 'inline-block',
            color: '#ff0000',
            fontFamily: "'Orbitron', sans-serif",
            // 타이머 네온 효과도 제거
          }}>
            <Timer initialSeconds={phaseSeconds} onExpire={handleExpire} />
          </div>
          {view === "main" && (
            <p style={{ color: 'white', marginTop: '15px', letterSpacing: '1px', fontFamily: "'Orbitron', sans-serif" }}>
              [SYSTEM] 변론 방식을 선택하십시오.
            </p>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', minHeight: '550px' }}>
        {view === "result" ? <ResultAi /> : view === "waiting" ? <WaitingAi /> : (
          <div style={{ display: 'flex', gap: '40px', justifyContent: 'center' }}>
            {view === "main" && (
              <>
                {/* 탄원서 제출 버튼 */}
                <button
                  onClick={() => setView("write")}
                  style={sfButtonStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#440000';
                    e.currentTarget.style.transform = 'scale(1.05)';
                    // boxShadow(광채) 제거
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(20, 0, 0, 0.8)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <span style={{ position: 'absolute', top: '-4px', left: '-4px', width: '20px', height: '20px', borderTop: '3px solid #ff0000', borderLeft: '3px solid #ff0000' }} />
                  <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', width: '20px', height: '20px', borderBottom: '3px solid #ff0000', borderRight: '3px solid #ff0000' }} />
                  <FontAwesomeIcon icon={faKeyboard} style={{ fontSize: '4.0rem', opacity: 0.6, marginBottom: '10px' }} />
                  <b style={orbitronTextStyle}>탄원서 제출</b>
                </button>

                {/* 심판 직접 변론 버튼 */}
                <button
                  onClick={() => setView("speak")}
                  style={sfButtonStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#440000';
                    e.currentTarget.style.transform = 'scale(1.05)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(20, 0, 0, 0.8)';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <span style={{ position: 'absolute', top: '-4px', left: '-4px', width: '20px', height: '20px', borderTop: '3px solid #ff0000', borderLeft: '3px solid #ff0000' }} />
                  <span style={{ position: 'absolute', bottom: '-4px', right: '-4px', width: '20px', height: '20px', borderBottom: '3px solid #ff0000', borderRight: '3px solid #ff0000' }} />
                  <FontAwesomeIcon icon={faMicrophone} style={{ fontSize: '4.0rem', opacity: 0.6, marginBottom: '10px' }} />
                  <b style={orbitronTextStyle}>심판 직접 변론</b>
                </button>
              </>
            )}
            {view === "speak" && <SpeakAi onBack={() => setView("main")} />}
            {view === "write" && <WriteAi onBack={() => setView("main")} />}
          </div>
        )}
      </div>
    </div>
  );
}