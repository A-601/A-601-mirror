// src/components/InGame/Timer.jsx
import { useEffect, useMemo, useRef, useState } from "react";

export default function Timer({
  initialSeconds = 60,
  onExpire,
  theme = "red",

  // ✅ 추가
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
      // 🌌 Night: deep purple horror (NightStage 테마와 매칭)
      return {
        border: "rgba(168, 85, 247, 0.55)", // neon violet
        bg: "rgba(11, 6, 20, 0.72)", // deep purple metal
        glow: "0 10px 26px rgba(0,0,0,0.55), 0 0 22px rgba(168,85,247,0.22), inset 0 0 18px rgba(76,29,149,0.18)",
        text: "#f5e9ff",
        textShadow:
          "0 0 12px rgba(168,85,247,0.55), 0 0 22px rgba(76,29,149,0.45)",
      };
    }

    // default: red
    return {
      border: "rgba(255, 0, 0, 0.60)",
      bg: "rgba(12, 7, 19, 0.60)",
      glow: "0 0 18px rgba(255,0,0,0.25)",
      text: "#fff",
      textShadow: "0 0 14px rgba(255,0,0,0.22)",
    };
  }, [theme]);

  return (
    <div
      className="w-[150px] h-[50px] flex items-center justify-center rounded-full backdrop-blur-sm"
      style={{
        border: `1px solid ${ui.border}`,
        background: ui.bg,
        boxShadow: ui.glow,
      }}
    >
      <span
        className="text-[30px] font-semibold tracking-wider"
        style={{ textShadow: ui.textShadow, color: ui.text }}
      >
        {mm}:{ss}
      </span>
    </div>
  );
}
