// src/components/InGame/roll.jsx
import { useEffect, useMemo, useRef } from "react";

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

export default function Roll({ roleType = "HUMAN", onClose }) {
  const role = useMemo(() => ROLE_MAP[roleType], [roleType]);
  if (!role) return null;

  const chosenImageRef = useRef(null);
  const chosenRoleRef = useRef(null);

  // ✅ 역할 변경될 때만 랜덤 이미지 고정 (기존 기능 유지)
  if (chosenRoleRef.current !== roleType) {
    chosenRoleRef.current = roleType;
    chosenImageRef.current = pickRandom(role.images);
  }

  const imageSrc = chosenImageRef.current;

  // ✅ ESC 닫기 (기존 기능 유지)
  useEffect(() => {
    if (!onClose) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <>
      {/* ✅ A-601 Terminal 스타일 (DeviceSettingModal과 톤 통일) */}
      <style>{`
        .a601-roll-overlay{
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px;
        }

        .a601-roll-backdrop{
          position:absolute;
          inset:0;
          background: rgba(0,0,0,0.78);
          backdrop-filter: blur(10px);
        }

        .a601-roll-terminal{
          position: relative;
          width: 507px;
          max-width: calc(100vw - 36px);
          height: 601px;
          max-height: calc(100vh - 36px);

          background: var(--color-panel-metal, #1a1010);
          border: 4px solid #331111;
          border-image: linear-gradient(to bottom right, #662222, #220505, #662222) 1;
          box-shadow:
            inset 0 0 50px rgba(0,0,0,0.8),
            0 0 30px rgba(255,0,0,0.15);
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .a601-roll-terminal::before,
        .a601-roll-terminal::after{
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;
          background: #220505;
          border: 2px solid #552222;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.8);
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
          border-bottom: 2px solid rgba(255,0,0,0.2);
        }

        .a601-roll-title{
          margin:0;
          font-size: 1.35rem;
          color: var(--color-neon-white, #fff0f0);
          text-shadow: 0 0 15px rgba(255,0,0,0.75);
          letter-spacing: 1px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-close{
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          border-bottom: 4px solid #000;
          color: #fff;
          font-size: 0.9rem;
          cursor: pointer;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          user-select:none;
          white-space:nowrap;
        }
        .a601-roll-close:active{
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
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
          gap: 10px;
          padding-top: 6px;
        }

        .a601-roll-roleName{
          color: #fff;
          font-size: 40px;
          font-weight: 700;
          letter-spacing: 1px;
          text-shadow: 0 0 14px rgba(255,0,0,0.35);
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-imageFrame{
          width: 180px;
          height: 260px;
          display:flex;
          align-items:center;
          justify-content:center;
          overflow:hidden;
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
          background: rgba(20,0,0,0.6);
          border: 1px solid rgba(255,0,0,0.9);
          box-shadow: inset 0 0 30px rgba(255,0,0,0.2), 0 0 20px rgba(255,0,0,0.08);
          padding: 12px;
        }

        .a601-roll-sectionHead{
          font-size: 0.95rem;
          color: rgba(255,255,255,0.85);
          letter-spacing: 0.6px;
          font-weight: 800;
          margin-bottom: 6px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-roll-sectionText{
          color: rgba(255,255,255,0.88);
          font-size: 0.92rem;
          line-height: 1.5;
          opacity: 0.95;
          font-family: "Noto Sans KR", sans-serif;
        }

        @media (max-width: 520px){
          .a601-roll-terminal{
            width: calc(100vw - 36px);
            height: auto;
          }
          .a601-roll-roleName{ font-size: 34px; }
          .a601-roll-imageFrame{ width: 170px; height: 245px; }
        }
      `}</style>

      <div
        className="a601-roll-overlay"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => {
          // ✅ 바깥 클릭 닫기 (기존 기능 유지)
          if (e.target === e.currentTarget) onClose?.();
        }}
      >
        <div className="a601-roll-backdrop" />

        <div className="relative z-10 a601-roll-terminal">
          {/* 헤더 */}
          <div className="a601-roll-header">
            <h2 className="a601-roll-title">ROLE ASSIGNMENT</h2>
            <button
              type="button"
              className="a601-roll-close"
              onClick={onClose}
              aria-label="닫기"
            >
              ⛔ CLOSE
            </button>
          </div>

          <div className="a601-roll-body">
            {/* 역할/이미지 */}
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

            {/* 설명 */}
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
    </>
  );
}
