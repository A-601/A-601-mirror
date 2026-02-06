// src/components/InGame/roll.jsx
import { useEffect, useMemo, useRef, useState } from "react";

const ROLE_MAP = {
  ALIEN: {
    name: "외계인",
    images: [
      new URL("../../assets/1.webp", import.meta.url).href,
      new URL("../../assets/2.webp", import.meta.url).href,
    ],
    win: "외계인의 수가 인간의 수와 같아지는 순간, 우주선은 외계인의 것이 된다.",
    ability: "매일 밤, 인간 1명을 은밀히 제거할 수 있다.",
  },
  HUMAN: {
    name: "연구원",
    images: [
      new URL("../../assets/3.webp", import.meta.url).href,
      new URL("../../assets/4.webp", import.meta.url).href,
      new URL("../../assets/5.webp", import.meta.url).href,
    ],
    win: "모든 외계인을 제거하고 살아남아 우주선을 지켜라.",
    ability: "특별한 능력은 없지만, 토론과 추리로 게임의 흐름을 바꿀 수 있다.",
  },
  PIRATE: {
    name: "밀항자",
    images: [new URL("../../assets/6.webp", import.meta.url).href],
    win: "모든 외계인이 제거되고, 자신이 생존해 있다면 승리한다.",
    ability: "낮 시간에만 단 한 번, 원하는 대상 1명을 즉시 처형할 수 있다.",
  },
  SYSTEM_ENGINEER: {
    name: "시스템 엔지니어",
    images: [new URL("../../assets/7.webp", import.meta.url).href],
    win: "인간 진영이 승리할 때까지 생존하라.",
    ability:
      "매일 밤, 선택한 연구원 1명의 방 보안을 강화해 외계인의 공격을 막는다.",
  },
  VIDEO_ENGINEER: {
    name: "영상 엔지니어",
    images: [new URL("../../assets/8.webp", import.meta.url).href],
    win: "외계인을 모두 밝혀내 인간 진영의 승리를 이끌어라.",
    ability: "매일 밤, 선택한 연구원 1명의 정체를 확인할 수 있다.",
  },
};

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

export default function Roll({ roleType = "HUMAN", onClose, theme = "red" }) {
  const isMorning = theme === "morning" || theme === "blue";
  const isPurple = theme === "purple" || theme === "night" || theme === "dark";

  const role = useMemo(() => ROLE_MAP[roleType], [roleType]);
  if (!role) return null;

  const chosenImageRef = useRef(null);
  const chosenRoleRef = useRef(null);

  // ✅ 역할 변경될 때만 랜덤 이미지 고정
  if (chosenRoleRef.current !== roleType) {
    chosenRoleRef.current = roleType;
    chosenImageRef.current = pickRandom(role.images);
  }

  const imageSrc = chosenImageRef.current;

  // ✅ ESC 닫기
  useEffect(() => {
    if (!onClose) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  /* =========================================================
     ✅ MorningStage와 동일한 “고정 캔버스 + scale” 반응형
     - 기존 terminal(507x601)을 "원본 캔버스"로 두고
       overlay 안에서 scale로만 줄임
     ========================================================= */
  const BASE_W = 507;
  const BASE_H = 601;
  const FIXED_PADDING = 18; // 기존 overlay padding과 동일하게 유지
  const MIN_SCALE = 0.6;

  const overlayRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;

      const w = cr.width;
      const h = cr.height;

      const availW = Math.max(0, w - FIXED_PADDING * 2);
      const availH = Math.max(0, h - FIXED_PADDING * 2);

      const sByW = availW / BASE_W;
      const sByH = availH / BASE_H;

      const raw = Math.min(sByW, sByH, 1);
      const next = Math.max(raw, MIN_SCALE);

      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <>
      <style>{`
        .a601-roll-overlay{
          position: fixed;
          inset: 0;
          z-index: 9999;

          /* ✅ 기존 유지 */
          display: flex;
          align-items: center;
          justify-content: center;

          padding: ${FIXED_PADDING}px;

          /* ✅ overlay 자체는 절대 스크롤 안 생기게 */
          overflow: hidden;
        }

        .a601-roll-backdrop{
          position:absolute;
          inset:0;
          background: ${
            isMorning
              ? "rgba(0,0,0,0.55)"
              : isPurple
                ? "rgba(0,0,0,0.86)"
                : "rgba(0,0,0,0.78)"
          };
          backdrop-filter: blur(10px);
        }

        /* ✅✅ MorningStage처럼: scale된 점유영역(중앙정렬용 sizer) */
        .a601-roll-sizer{
          width: calc(${BASE_W}px * var(--roll-scale, 1));
          height: calc(${BASE_H}px * var(--roll-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 10;
          pointer-events: auto;
        }

        /* ✅ "원본 캔버스(507x601)" 자체는 고정 크기 */
        .a601-roll-terminal{
          position: relative;
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          /* ✅ 핵심: 안의 모든 요소는 스케일로만 줄어든다 */
          transform: scale(var(--roll-scale, 1));
          transform-origin: center center;

          background: ${
            isMorning
              ? "rgba(255,255,255,0.88)"
              : isPurple
                ? "rgba(12, 7, 19, 0.92)"
                : "var(--color-panel-metal, #1a1010)"
          };

          border: 4px solid ${
            isMorning
              ? "rgba(255,159,28,0.55)"
              : isPurple
                ? "rgba(168, 85, 247, 0.55)"
                : "#331111"
          };

          border-image: ${
            isMorning
              ? "linear-gradient(to bottom right, rgba(255,209,102,0.75), rgba(255,255,255,0.95), rgba(255,159,28,0.70)) 1"
              : isPurple
                ? "linear-gradient(to bottom right, rgba(168,85,247,0.75), rgba(255,255,255,0.08), rgba(88,28,135,0.85)) 1"
                : "linear-gradient(to bottom right, #662222, #220505, #662222) 1"
          };

          box-shadow: ${
            isMorning
              ? "inset 0 0 40px rgba(0,0,0,0.06), 0 18px 42px rgba(0,0,0,0.16), 0 0 26px rgba(255,159,28,0.14)"
              : isPurple
                ? "inset 0 0 60px rgba(0,0,0,0.85), 0 18px 50px rgba(0,0,0,0.55), 0 0 34px rgba(168,85,247,0.16)"
                : "inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255,0,0,0.15)"
          };

          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;

          /* ✅ 기존의 max-width/height로 레이아웃 바뀌는 것 방지 */
          max-width: none;
          max-height: none;
        }

        .a601-roll-terminal::before,
        .a601-roll-terminal::after{
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;

          background: ${
            isMorning
              ? "rgba(255,255,255,0.95)"
              : isPurple
                ? "rgba(18, 10, 28, 0.95)"
                : "#220505"
          };

          border: 2px solid ${
            isMorning
              ? "rgba(255,159,28,0.40)"
              : isPurple
                ? "rgba(168,85,247,0.35)"
                : "#552222"
          };

          box-shadow: inset 2px 2px 5px ${
            isMorning ? "rgba(0,0,0,0.12)" : "rgba(0,0,0,0.8)"
          };

          top: 10px;
        }
        .a601-roll-terminal::before{ left: 10px; }
        .a601-roll-terminal::after{ right: 10px; }

        .a601-roll-header{
          display:flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
          padding-bottom: 10px;
          border-bottom: 2px solid ${
            isMorning
              ? "rgba(255,159,28,0.22)"
              : isPurple
                ? "rgba(168,85,247,0.22)"
                : "rgba(255,0,0,0.2)"
          };
        }

        .a601-roll-title{
          margin:0;
          font-size: 1.35rem;
          color: ${
            isMorning
              ? "#111"
              : isPurple
                ? "rgba(245,240,255,0.92)"
                : "var(--color-neon-white, #fff0f0)"
          };

          text-shadow: ${
            isMorning
              ? "0 1px 0 rgba(255,255,255,0.55), 0 0 16px rgba(255,159,28,0.22), 0 0 26px rgba(255,209,102,0.18)"
              : isPurple
                ? "0 0 18px rgba(168,85,247,0.28), 0 0 44px rgba(88,28,135,0.18)"
                : "0 0 15px rgba(255,0,0,0.75)"
          };

          letter-spacing: 1px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-close{
          font-family: "Orbitron","Noto Sans KR",sans-serif;
          padding: 10px 12px;

          background: ${
            isMorning
              ? "linear-gradient(to bottom, rgba(255,209,102,0.60), rgba(255,255,255,0.92))"
              : isPurple
                ? "linear-gradient(to bottom, rgba(40,18,60,0.95), rgba(10,5,20,0.95))"
                : "linear-gradient(to bottom, #331111, #110505)"
          };

          border: 2px solid ${
            isMorning
              ? "rgba(255,159,28,0.55)"
              : isPurple
                ? "rgba(168,85,247,0.55)"
                : "#552222"
          };

          border-bottom: 4px solid rgba(0,0,0, ${isMorning ? "0.22" : "1"});

          color: ${isMorning ? "#111" : "rgba(245,240,255,0.92)"};
          font-size: 0.9rem;
          cursor: pointer;

          box-shadow: ${
            isMorning
              ? "0 8px 16px rgba(0,0,0,0.12), 0 0 16px rgba(255,159,28,0.10)"
              : isPurple
                ? "0 10px 22px rgba(0,0,0,0.55), 0 0 22px rgba(168,85,247,0.12)"
                : "0 5px 10px rgba(0,0,0,0.5)"
          };

          transition: 0.1s;
          user-select:none;
          white-space:nowrap;
        }
        .a601-roll-close:active{
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: ${
            isMorning
              ? "0 3px 8px rgba(0,0,0,0.12), 0 0 10px rgba(255,159,28,0.10)"
              : isPurple
                ? "0 6px 14px rgba(0,0,0,0.55), 0 0 14px rgba(168,85,247,0.10)"
                : "0 2px 5px rgba(0,0,0,0.5)"
          };
        }

        .a601-roll-body{
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .a601-roll-role{
          display:flex;
          flex-direction:column;
          align-items:center;
        }

        .a601-roll-roleName{
          color: ${isMorning ? "#111" : "rgba(245,240,255,0.92)"};
          font-size: 40px;
          font-weight: 700;
          letter-spacing: 1px;

          text-shadow: ${
            isMorning
              ? "0 1px 0 rgba(255,255,255,0.55), 0 0 18px rgba(255,159,28,0.20)"
              : isPurple
                ? "0 0 18px rgba(168,85,247,0.22), 0 0 44px rgba(88,28,135,0.16)"
                : "0 0 14px rgba(255,0,0,0.35)"
          };

          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-imageFrame{
          width: 180px;
          height: 200px;
          display:flex;
          align-items:center;
          justify-content:center;
          overflow:hidden;
          filter: ${isPurple ? "drop-shadow(0 10px 18px rgba(0,0,0,0.6))" : "none"};
        }

        .a601-roll-image{
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .a601-roll-sections{
          flex: 1;
          min-height: 0;
          display:flex;
          flex-direction:column;
          gap: 12px;
          padding: 4px 6px 0;
        }

        .a601-roll-section{
          background: ${
            isMorning
              ? "rgba(255,255,255,0.72)"
              : isPurple
                ? "rgba(18, 10, 28, 0.70)"
                : "rgba(20,0,0,0.6)"
          };

          border: 1px solid ${
            isMorning
              ? "rgba(255,159,28,0.55)"
              : isPurple
                ? "rgba(168,85,247,0.45)"
                : "rgba(255,0,0,0.9)"
          };

          box-shadow: ${
            isMorning
              ? "inset 0 0 26px rgba(255,159,28,0.10), 0 0 16px rgba(0,0,0,0.08)"
              : isPurple
                ? "inset 0 0 34px rgba(168,85,247,0.10), 0 0 18px rgba(0,0,0,0.35)"
                : "inset 0 0 30px rgba(255,0,0,0.2), 0 0 20px rgba(255,0,0,0.08)"
          };

          padding: 12px;
        }

        .a601-roll-sectionHead{
          font-size: 0.95rem;
          color: ${
            isMorning ? "rgba(20,20,20,0.88)" : "rgba(245,240,255,0.85)"
          };
          letter-spacing: 0.6px;
          font-weight: 800;
          margin-bottom: 6px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-sectionText{
          color: ${
            isMorning ? "rgba(25,25,25,0.82)" : "rgba(240,235,255,0.88)"
          };
          font-size: 0.92rem;
          line-height: 1.5;
          opacity: 0.95;
          font-family: "Noto Sans KR", sans-serif;
        }

        /* ✅ 기존 mobile media는 "레이아웃 변경"이라서 제거/무력화.
           스케일로만 처리해야 MorningStage처럼 일관됨.
           (원하면 아래를 완전히 지워도 됨) */
        @media (max-width: 520px){
          .a601-roll-terminal{
            width: ${BASE_W}px;
            height: ${BASE_H}px;
          }
          .a601-roll-roleName{ font-size: 40px; }
          .a601-roll-imageFrame{ width: 180px; height: 200px; }
        }
      `}</style>

      <div
        ref={overlayRef}
        className="a601-roll-overlay"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose?.();
        }}
        style={{ ["--roll-scale"]: scale }}
      >
        <div className="a601-roll-backdrop" />

        {/* ✅✅ scale 점유영역 + 원본 캔버스 */}
        <div className="a601-roll-sizer">
          <div className="a601-roll-terminal">
            <div className="a601-roll-header">
              <h2 className="a601-roll-title">ROLE ASSIGNMENT</h2>
              <button
                type="button"
                className="a601-roll-close"
                onClick={onClose}
                aria-label="닫기"
              >
                CLOSE
              </button>
            </div>

            <div className="a601-roll-body">
              <div className="a601-roll-role">
                <div className="a601-roll-roleName">{role.name}</div>

                <div className="a601-roll-imageFrame">
                  <img
                    src={imageSrc}
                    alt={role.name}
                    className="a601-roll-image"
                  />
                </div>
              </div>

              <div className="a601-roll-sections">
                <div className="a601-roll-section">
                  <div className="a601-roll-sectionHead">[승리 조건]</div>
                  <div className="a601-roll-sectionText">{role.win}</div>
                </div>

                <div className="a601-roll-section">
                  <div className="a601-roll-sectionHead">[능력]</div>
                  <div className="a601-roll-sectionText">{role.ability}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
