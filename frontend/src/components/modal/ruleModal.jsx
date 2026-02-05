// src/components/modal/ruleModal.jsx
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useRef, useState } from "react";

const buildRuleImages = () =>
  Array.from(
    { length: 14 },
    (_, i) => new URL(`../../assets/rule_${i + 1}.webp`, import.meta.url).href,
  );

export default function RuleModal({ isOpen, onClose, theme = "red" }) {
  const isMorning = theme === "morning" || theme === "blue";
  const isPurple = theme === "purple" || theme === "night" || theme === "dark";

  const ui = useMemo(() => {
    if (isMorning) {
      return {
        backdrop: "bg-black/40",
        panelBg: "rgba(255, 255, 255, 0.86)",
        panelBorder: "rgba(255, 159, 28, 0.55)",
        panelShadow:
          "0px 14px 50px 14px rgba(0,0,0,0.16), 0 0 34px rgba(255,159,28,0.18)",

        contentBg: "rgba(255, 255, 255, 0.80)",

        navBorder: "rgba(255, 159, 28, 0.65)",
        navBorderDisabled: "rgba(255, 159, 28, 0.25)",
        navIcon: "#111",
        navIconDisabled: "rgba(0,0,0,0.25)",

        doneBorder: "rgba(255, 111, 0, 0.65)",
        doneShadow: "0px 6px 18px 8px rgba(255, 159, 28, 0.16)",
        doneBg:
          "radial-gradient(60% 60% at 50% 45%, rgba(255,209,102,1) 0%, rgba(255,159,28,1) 38%, rgba(255,255,255,0.92) 100%)",
        doneText: "#111",
      };
    }

    if (isPurple) {
      return {
        backdrop: "bg-black/70",
        panelBg: "rgba(12, 7, 19, 0.92)",
        panelBorder: "rgba(168, 85, 247, 0.65)",
        panelShadow:
          "inset 0 0 60px rgba(0,0,0,0.85), 0px 18px 60px rgba(0,0,0,0.55), 0 0 34px rgba(168,85,247,0.14)",

        contentBg: "rgba(18, 10, 28, 0.70)",

        navBorder: "rgba(168, 85, 247, 0.75)",
        navBorderDisabled: "rgba(168, 85, 247, 0.22)",
        navIcon: "rgba(245,240,255,0.92)",
        navIconDisabled: "rgba(245,240,255,0.28)",

        doneBorder: "rgba(168, 85, 247, 0.85)",
        doneShadow: "0px 8px 26px 10px rgba(168,85,247,0.16)",
        doneBg:
          "radial-gradient(60% 60% at 50% 45%, rgba(168,85,247,0.95) 0%, rgba(88,28,135,0.98) 42%, rgba(12,7,19,0.96) 100%)",
        doneText: "rgba(245,240,255,0.92)",
      };
    }

    // 기존 레드
    return {
      backdrop: "bg-black/60",
      panelBg: "#0c0713e6",
      panelBorder: "#ff0000",
      panelShadow: "0px 4px 34.5px 29px #53070e8f",

      contentBg: "transparent",

      navBorder: "#ff0000",
      navBorderDisabled: "rgba(255,0,0,0.30)",
      navIcon: "white",
      navIconDisabled: "#ffffff50",

      doneBorder: "#ff1c1c",
      doneShadow: "0px 4px 20px 10px #f8747433",
      doneBg:
        "radial-gradient(50% 50% at 49% 50%, rgba(255,0,0,1) 4%, rgba(137,3,9,1) 29%, rgba(12,7,19,1) 100%)",
      doneText: "white",
    };
  }, [isMorning, isPurple]);

  const ruleImages = useMemo(() => buildRuleImages(), []);
  const total = ruleImages.length;

  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) setCurrentIndex(0);
  }, [isOpen]);

  const handlePrevious = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (currentIndex < total - 1) setCurrentIndex((prev) => prev + 1);
  };

  const isFirstPage = currentIndex === 0;
  const isLastPage = currentIndex === total - 1;

  const handleComplete = () => {
    setCurrentIndex(0);
    onClose?.();
  };

  const handleClose = () => {
    setCurrentIndex(0);
    onClose?.();
  };

  /* =========================================================
     ✅ Roll/MorningStage와 동일한 “고정 캔버스 + scale” 반응형
     - 기존 panel(937x584)을 "원본 캔버스"로 두고
       overlay에서 scale로만 줄임
     ========================================================= */
  const BASE_W = 937;
  const BASE_H = 584;
  const FIXED_PADDING = 18; // 기존 overlay padding과 동일
  const MIN_SCALE = 0.6;

  const overlayRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className={`fixed inset-0 z-50 flex items-center justify-center ${ui.backdrop}`}
      style={{
        padding: FIXED_PADDING,
        overflow: "hidden",
        ["--rule-scale"]: scale,
      }}
    >
      {/* backdrop click */}
      <div className="absolute inset-0" onClick={handleClose} />

      {/* ✅ scale 점유영역(sizer) */}
      <div
        className="relative z-10"
        style={{
          width: `calc(${BASE_W}px * var(--rule-scale, 1))`,
          height: `calc(${BASE_H}px * var(--rule-scale, 1))`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "auto",
        }}
      >
        {/* ✅ 원본 캔버스(937x584) */}
        <div
          className="relative rounded-[28px] border border-solid"
          style={{
            width: `${BASE_W}px`,
            height: `${BASE_H}px`,
            background: ui.panelBg,
            borderColor: ui.panelBorder,
            boxShadow: ui.panelShadow,

            transform: "scale(var(--rule-scale, 1))",
            transformOrigin: "center center",
          }}
        >
          <div
            className="absolute rounded-[19px] overflow-hidden"
            style={{
              top: "3.4%", // 20 / 584
              left: "3.6%", // 34 / 937
              width: "92.3%", // 865 / 937
              height: "78.8%", // 460 / 584
              background: ui.contentBg,
            }}
          >
            <img
              src={ruleImages[currentIndex]}
              alt={`룰 설명 ${currentIndex + 1}`}
              className="w-full h-full object-contain select-none"
              draggable={false}
              style={
                isPurple
                  ? { filter: "contrast(1.02) saturate(1.02) brightness(0.95)" }
                  : undefined
              }
            />
          </div>

          <div className="absolute bottom-[31px] left-0 right-0 flex items-center justify-center gap-[15px]">
            <button
              onClick={handlePrevious}
              disabled={isFirstPage}
              className={`w-[42px] h-[42px] border-2 border-solid rounded-[14px] transition-transform flex items-center justify-center ${
                isFirstPage
                  ? "cursor-not-allowed opacity-40"
                  : "hover:scale-105 active:scale-95"
              }`}
              style={{
                borderColor: isFirstPage ? ui.navBorderDisabled : ui.navBorder,
                background: isMorning
                  ? "rgba(255,255,255,0.55)"
                  : isPurple
                    ? "rgba(18,10,28,0.70)"
                    : "transparent",
              }}
              aria-label="이전"
            >
              <LeftOutlined
                style={{
                  fontSize: "28px",
                  color: isFirstPage ? ui.navIconDisabled : ui.navIcon,
                }}
              />
            </button>

            <button
              onClick={handleComplete}
              className="w-[160px] h-[48px] rounded-[10px] border border-solid transition-transform hover:scale-105 active:scale-95 text-[20px]"
              style={{
                borderColor: ui.doneBorder,
                boxShadow: ui.doneShadow,
                background: ui.doneBg,
                color: ui.doneText,
                fontFamily: "'Orbitron', sans-serif",
                fontWeight: 500,
                letterSpacing: 0.4,
              }}
              aria-label="완료"
            >
              완료
            </button>

            <button
              onClick={handleNext}
              disabled={isLastPage}
              className={`w-[42px] h-[42px] border-2 border-solid rounded-[14px] transition-transform flex items-center justify-center ${
                isLastPage
                  ? "cursor-not-allowed opacity-40"
                  : "hover:scale-105 active:scale-95"
              }`}
              style={{
                borderColor: isLastPage ? ui.navBorderDisabled : ui.navBorder,
                background: isMorning
                  ? "rgba(255,255,255,0.55)"
                  : isPurple
                    ? "rgba(18,10,28,0.70)"
                    : "transparent",
              }}
              aria-label="다음"
            >
              <RightOutlined
                style={{
                  fontSize: "28px",
                  color: isLastPage ? ui.navIconDisabled : ui.navIcon,
                }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
