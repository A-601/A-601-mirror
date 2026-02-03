// src/components/InGame/Timer.jsx
import { useEffect, useMemo, useRef, useState } from "react";

/** ✅ 0~1 보간 */
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** ✅ #rrggbb -> {r,g,b} */
const hexToRgb = (hex) => {
  const h = String(hex || "")
    .replace("#", "")
    .trim();
  if (h.length !== 6) return { r: 255, g: 255, b: 255 };
  const n = parseInt(h, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
};

/** ✅ {r,g,b} -> #rrggbb */
const rgbToHex = ({ r, g, b }) => {
  const to2 = (x) =>
    String(Math.max(0, Math.min(255, x | 0)).toString(16)).padStart(2, "0");
  return `#${to2(r)}${to2(g)}${to2(b)}`;
};

/** ✅ 두 색상(#rrggbb) 선형 보간 */
const lerpColor = (fromHex, toHex, t) => {
  const a = hexToRgb(fromHex);
  const b = hexToRgb(toHex);
  const tt = clamp01(t);
  return rgbToHex({
    r: a.r + (b.r - a.r) * tt,
    g: a.g + (b.g - a.g) * tt,
    b: a.b + (b.b - a.b) * tt,
  });
};

export default function Timer({
  initialSeconds = 60,
  onExpire,
  theme = "red",
  onTick,
}) {
  const [sec, setSec] = useState(initialSeconds);
  const expiredRef = useRef(false);
  const intervalRef = useRef(null);

  // ✅ initialSeconds가 변경되면 타이머 리셋
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    setSec(initialSeconds);
    expiredRef.current = false;

    intervalRef.current = setInterval(() => {
      setSec((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [initialSeconds]);

  // ✅ 추가: 남은 초를 상위에 통지
  useEffect(() => {
    onTick?.(sec);
  }, [sec, onTick]);

  // ✅ 0초 도달 시 onExpire 1회 호출
  useEffect(() => {
    if (sec <= 0 && !expiredRef.current) {
      expiredRef.current = true;
      onExpire?.();
    }
  }, [sec, onExpire]);

  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");

  // ✅ 테마별 컬러 토큰
  const ui = useMemo(() => {
    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    if (isMorning) {
      return {
        border: "rgba(255, 159, 28, 0.55)",
        bg: "rgba(255, 255, 255, 0.55)",
        glow: "0 10px 22px rgba(0,0,0,0.10), 0 0 18px rgba(255,159,28,0.18)",
        text: "#1b1b1b",
        textShadow:
          "0 1px 0 rgba(255,255,255,0.70), 0 0 14px rgba(255,159,28,0.22)",
      };
    }

    if (isNight) {
      return {
        border: "rgba(168, 85, 247, 0.55)",
        bg: "rgba(11, 6, 20, 0.72)",
        glow: "0 10px 26px rgba(0,0,0,0.55), 0 0 22px rgba(168,85,247,0.22), inset 0 0 18px rgba(76,29,149,0.18)",
        text: "#f5e9ff",
        textShadow:
          "0 0 12px rgba(168,85,247,0.55), 0 0 22px rgba(76,29,149,0.45)",
      };
    }

    return {
      border: "rgba(255, 0, 0, 0.60)",
      bg: "rgba(12, 7, 19, 0.60)",
      glow: "0 0 18px rgba(255,0,0,0.25)",
      text: "#fff",
      textShadow: "0 0 14px rgba(255,0,0,0.22)",
    };
  }, [theme]);

  /**
   * ✅ 핵심: 10초~0초 구간에서 글자색을 점차 붉게
   * - sec=10 -> 기본색(ui.text)
   * - sec=0  -> 완전 레드(#ff0000)
   */
  const { dynamicTextColor, dynamicTextShadow } = useMemo(() => {
    // 10초 이하일 때만 0~1로 증가
    const t = sec <= 10 ? (10 - sec) / 10 : 0;

    const targetRed = "#ff0000";
    const c = t > 0 ? lerpColor(ui.text, targetRed, t) : ui.text;

    // 붉은 글로우도 같이 강화(점진)
    // t=0 -> 기존 shadow
    // t=1 -> 강한 red glow
    const redGlow = `0 0 14px rgba(255,0,0,0.55), 0 0 26px rgba(255,0,0,0.25)`;
    const shadow =
      t > 0
        ? `${ui.textShadow}, ${redGlow.replace("0.55", String(0.1 + 0.45 * t)).replace("0.25", String(0.05 + 0.2 * t))}`
        : ui.textShadow;

    return {
      dynamicTextColor: c,
      dynamicTextShadow: shadow,
    };
  }, [sec, ui.text, ui.textShadow]);

  return (
    <div className="flex items-center justify-center text-white">
      <span
        className="text-[30px] font-semibold tracking-wider"
        style={{
          color: dynamicTextColor,
          textShadow: dynamicTextShadow,
        }}
      >
        {mm}:{ss}
      </span>
    </div>
  );
}
