// src/pages/Lobby/stages/AiStage.jsx
import { faKeyboard } from "@fortawesome/free-regular-svg-icons";
import { faMicrophone } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { message } from "antd";
import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import SpeechRecognition from "react-speech-recognition";

import { useParticipants } from "../../../hooks/lobby/useParticipants";

import { gameService } from "../../../api/services/game.service";
import { useAppStore } from "../../../store";

import SpeakAi from "../../../components/InGame/speakAi";
import Timer from "../../../components/InGame/Timer";
import WriteAi from "../../../components/InGame/writeAi";

export default function AiStage() {
  // main | speak | write | submitted
  const [view, setView] = useState("main");

  const phaseSeconds = useAppStore((s) => s.phaseSeconds);
  const currentTurn = useAppStore((s) => s.currentTurn);
  const roomId = useAppStore((s) => s.roomId);

  // ✅ 중복 제출 방지
  const submittedRef = useRef(false);

  // ✅ (꼬임 방지) stage가 ai로 "다시 들어올 때" 초기화 필요
  const currentStage = useAppStore((s) => s.currentStage);
  const lastTurnRef = useRef(currentTurn);

  const { myUserId } = useParticipants();
  const deadUserIds = useAppStore((s) => s.deadUserIds);
  const isMeDead = useMemo(() => (deadUserIds || []).includes(myUserId), [deadUserIds, myUserId]);

  useEffect(() => {
    if (currentStage === "ai") {
      const turnChanged = lastTurnRef.current !== currentTurn;
      if (turnChanged || view === "submitted" || submittedRef.current) {
        submittedRef.current = false;
        setView("main");
      }
      lastTurnRef.current = currentTurn;
    }

    return () => {
      try {
        SpeechRecognition.stopListening();
      } catch {
        /* ignore */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStage, currentTurn]);

  const handleExpire = useCallback(async () => {
    // ✅ 이미 제출했거나 사망자이면 아무것도 안 함
    if (submittedRef.current || isMeDead) return;

    try {
      SpeechRecognition.stopListening();
    } catch {
      /* ignore */
    }

    const writeText = (sessionStorage.getItem("writeText") || "").trim();
    const speakText = (sessionStorage.getItem("speakText") || "").trim();

    const defenseText =
      view === "speak"
        ? speakText || "변론 없음"
        : view === "write"
          ? writeText || "변론 없음"
          : writeText || speakText || "변론 없음";

    submittedRef.current = true;
    setView("submitted");

    if (roomId && currentTurn) {
      const res = await gameService.submitDefense(
        roomId,
        currentTurn,
        defenseText,
      );
      if (!res?.success) {
        message.error(res?.error ?? "제출 실패");
        submittedRef.current = false;
        setView("main");
      }
    } else {
      submittedRef.current = false;
      setView("main");
    }
  }, [view, currentTurn, roomId, isMeDead]);

  // ======= 스타일(“위 코드” 유지: 아이콘 + 버튼 높이 180) =======
  const sfButtonStyle = {
    position: "relative",
    width: "360px",
    height: "180px",
    background: "rgba(20, 0, 0, 0.8)",
    border: "1px solid #880000",
    color: "#ff0000",
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    transition: "0.3s",
    fontFamily: "'Orbitron', sans-serif",
  };

  const orbitronTextStyle = {
    fontSize: "1.8rem",
    fontWeight: "700",
    letterSpacing: "2px",
  };

  const submittedPanelStyle = {
    width: "860px",
    minHeight: "420px",
    border: "1px solid #ff0000",
    background: "rgba(10, 0, 0, 0.95)",
    boxShadow: "0 0 30px rgba(255, 0, 0, 0.2)",
    padding: "40px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    fontFamily: "'Orbitron', sans-serif",
  };

  /* =========================================================
     ✅ MorningStage와 동일한 “고정 캔버스 + 스케일” 반응형
     - fixed overlay 유지하되, 내부를 1280x760 캔버스로 고정하고 scale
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

  // ✅ scale에 따라 버튼/패널 hover가 “너무 크게” 느껴지지 않게:
  // (필수는 아니지만 UX 안정성 좋음) - hover scale은 기존 유지(1.05)
  // 별도 조정 원하면 여기서 조정 가능.

  return (
    <div
      className="fixed inset-0 z-[9999]"
      style={{ backgroundColor: "#0a0000" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
        @keyframes blink {
          0%,100% { opacity: 1; }
          50% { opacity: .35; }
        }

        /* ✅✅✅ MorningStage 동일 패턴: 바깥 래퍼(패딩 고정 + 중앙) */
        .ai-stage-viewport {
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

        /* ✅ 스케일된 실제 점유 영역(중앙정렬용) */
        .ai-stage-sizer {
          width: calc(${BASE_W}px * var(--ai-scale, 1));
          height: calc(${BASE_H}px * var(--ai-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        /* ✅ 고정 캔버스 */
        .ai-terminal-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;
          margin: 0;
          padding: 0;
          box-sizing: border-box;

          transform: scale(var(--ai-scale, 1));
          transform-origin: center center;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;

          position: relative; /* ✅ 오버레이/타이머 배치 기준 */
          overflow: visible;
        }
      `}</style>

      {/* ✅ submitted 상태에서도 타이머는 필요하면 보이게/숨기게 선택인데,
          네 “위 코드”는 submitted에서도 타이머 영역을 렌더(조건이 view !== waiting/result) 했었음.
          지금 요구사항(제출 완료 화면 집중)을 고려해 submitted일 때는 숨김으로 유지. */}
      {view !== "submitted" && (
        <div
          style={{
            textAlign: "center",
            marginTop: "80px",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              fontSize: "3.5rem",
              fontWeight: "bold",
              border: "2px solid #ff0000",
              padding: "5px 30px",
              background: "rgba(255, 0, 0, 0.1)",
              marginBottom: "15px",
              display: "inline-block",
              color: "#ff0000",
              fontFamily: "'Orbitron', sans-serif",
            }}
          >
            <Timer initialSeconds={phaseSeconds} onExpire={handleExpire} />
          </div>

          {view === "main" && !isMeDead && (
            <p
              style={{
                color: "white",
                marginTop: "15px",
                letterSpacing: "1px",
                fontFamily: "'Orbitron', sans-serif",
              }}
            >
              [SYSTEM] 변론 방식을 선택하십시오.
            </p>
          )}
        </div>
      )}

      <div
        ref={stageRef}
        className="ai-stage-viewport"
        style={{ ["--ai-scale"]: scale }}
      >
        {/* ✅ 제출 완료 화면: 서버 JUDGMENT(stage waiting) 올 때까지 여기서 대기 */}
        {view === "submitted" ? (
          <div style={submittedPanelStyle}>
            <div
              style={{
                fontSize: "0.9rem",
                color: "#880000",
                letterSpacing: "6px",
              }}
            >
              DEFENSE_PACKET_SENT
            </div>
            <div
              style={{
                marginTop: "18px",
                fontSize: "2.2rem",
                color: "#ff0000",
                fontWeight: 800,
                letterSpacing: "2px",
                textShadow: "0 0 10px rgba(255,0,0,.35)",
              }}
            >
              변론 제출 완료
            </div>
            <div
              style={{
                marginTop: "18px",
                fontSize: "1rem",
                color: "#ffffff",
                opacity: 0.8,
              }}
            >
              판결 단계로 전환 중입니다...
            </div>
            <div
              style={{
                marginTop: "26px",
                fontSize: "0.9rem",
                color: "#ff0000",
                opacity: 0.8,
                animation: "blink 1.1s infinite",
              }}
            >
              [WAITING FOR SERVER PHASE: JUDGMENT]
            </div>
          </div>
        ) : (
          <div
            style={{ display: "flex", gap: "40px", justifyContent: "center" }}
          >
            {view === "main" && (
              isMeDead ? (
                <div style={{
                  width: "600px",
                  minHeight: "220px",
                  border: "1px solid #ff0000",
                  background: "rgba(10, 0, 0, 0.95)",
                  boxShadow: "0 0 30px rgba(255, 0, 0, 0.2)",
                  padding: "30px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  fontFamily: "'Orbitron', sans-serif",
                }}>
                  <div style={{ fontSize: "2.2rem", color: "#ff0000", fontWeight: 800 }}>[SYSTEM] 당신은 죽으셨습니다.</div>
                  <div style={{ marginTop: "12px", color: "#ffffff", opacity: 0.9 }}>게임 진행을 기다려주세요.</div>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setView("write")}
                    style={sfButtonStyle}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#440000";
                      e.currentTarget.style.transform = "scale(1.05)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(20, 0, 0, 0.8)";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: "-4px",
                        left: "-4px",
                        width: "20px",
                        height: "20px",
                        borderTop: "3px solid #ff0000",
                        borderLeft: "3px solid #ff0000",
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: "-4px",
                        right: "-4px",
                        width: "20px",
                        height: "20px",
                        borderBottom: "3px solid #ff0000",
                        borderRight: "3px solid #ff0000",
                      }}
                    />
                    <FontAwesomeIcon
                      icon={faKeyboard}
                      style={{
                        fontSize: "4.0rem",
                        opacity: 0.6,
                        marginBottom: "10px",
                      }}
                    />
                    <b style={orbitronTextStyle}>탄원서 제출</b>
                  </button>

                  <button
                    onClick={() => setView("speak")}
                    style={sfButtonStyle}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#440000";
                      e.currentTarget.style.transform = "scale(1.05)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "rgba(20, 0, 0, 0.8)";
                      e.currentTarget.style.transform = "scale(1)";
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: "-4px",
                        left: "-4px",
                        width: "20px",
                        height: "20px",
                        borderTop: "3px solid #ff0000",
                        borderLeft: "3px solid #ff0000",
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: "-4px",
                        right: "-4px",
                        width: "20px",
                        height: "20px",
                        borderBottom: "3px solid #ff0000",
                        borderRight: "3px solid #ff0000",
                      }}
                    />
                    <FontAwesomeIcon
                      icon={faMicrophone}
                      style={{
                        fontSize: "4.0rem",
                        opacity: 0.6,
                        marginBottom: "10px",
                      }}
                    />
                    <b style={orbitronTextStyle}>심판 직접 변론</b>
                  </button>
                </>
              )
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                width: "100%",
                flex: 1,
                minHeight: 0,
              }}
            >
              {/* ✅ 제출 완료 화면 */}
              {view === "submitted" ? (
                <div style={submittedPanelStyle}>
                  <div
                    style={{
                      fontSize: "0.9rem",
                      color: "#880000",
                      letterSpacing: "6px",
                    }}
                  >
                    DEFENSE_PACKET_SENT
                  </div>
                  <div
                    style={{
                      marginTop: "18px",
                      fontSize: "2.2rem",
                      color: "#ff0000",
                      fontWeight: 800,
                      letterSpacing: "2px",
                      textShadow: "0 0 10px rgba(255,0,0,.35)",
                    }}
                  >
                    변론 제출 완료
                  </div>
                  <div
                    style={{
                      marginTop: "18px",
                      fontSize: "1rem",
                      color: "#ffffff",
                      opacity: 0.8,
                    }}
                  >
                    판결 단계로 전환 중입니다...
                  </div>
                  <div
                    style={{
                      marginTop: "26px",
                      fontSize: "0.9rem",
                      color: "#ff0000",
                      opacity: 0.8,
                      animation: "blink 1.1s infinite",
                    }}
                  >
                    [WAITING FOR SERVER PHASE: JUDGMENT]
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    gap: "40px",
                    justifyContent: "center",
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  {view === "main" && (
                    <>
                      <button
                        onClick={() => setView("write")}
                        style={sfButtonStyle}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "#440000";
                          e.currentTarget.style.transform = "scale(1.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background =
                            "rgba(20, 0, 0, 0.8)";
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: "-4px",
                            left: "-4px",
                            width: "20px",
                            height: "20px",
                            borderTop: "3px solid #ff0000",
                            borderLeft: "3px solid #ff0000",
                          }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            bottom: "-4px",
                            right: "-4px",
                            width: "20px",
                            height: "20px",
                            borderBottom: "3px solid #ff0000",
                            borderRight: "3px solid #ff0000",
                          }}
                        />
                        <FontAwesomeIcon
                          icon={faKeyboard}
                          style={{
                            fontSize: "4.0rem",
                            opacity: 0.6,
                            marginBottom: "10px",
                          }}
                        />
                        <b style={orbitronTextStyle}>탄원서 제출</b>
                      </button>

                      <button
                        onClick={() => setView("speak")}
                        style={sfButtonStyle}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "#440000";
                          e.currentTarget.style.transform = "scale(1.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background =
                            "rgba(20, 0, 0, 0.8)";
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: "-4px",
                            left: "-4px",
                            width: "20px",
                            height: "20px",
                            borderTop: "3px solid #ff0000",
                            borderLeft: "3px solid #ff0000",
                          }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            bottom: "-4px",
                            right: "-4px",
                            width: "20px",
                            height: "20px",
                            borderBottom: "3px solid #ff0000",
                            borderRight: "3px solid #ff0000",
                          }}
                        />
                        <FontAwesomeIcon
                          icon={faMicrophone}
                          style={{
                            fontSize: "4.0rem",
                            opacity: 0.6,
                            marginBottom: "10px",
                          }}
                        />
                        <b style={orbitronTextStyle}>심판 직접 변론</b>
                      </button>
                    </>
                  )}

                  {view === "speak" && (
                    <SpeakAi onBack={() => setView("main")} />
                  )}
                  {view === "write" && (
                    <WriteAi onBack={() => setView("main")} />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
