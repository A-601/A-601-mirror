// src/components/InGame/Timer.jsx
import { useEffect, useMemo, useRef, useState } from "react";

export default function Timer({
  initialSeconds = 60,
  onExpire,
  theme = "red",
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

    return isMorning
      ? {
          border: "rgba(0, 163, 255, 0.55)",
          bg: "rgba(0, 10, 18, 0.70)",
          glow: "0 0 18px rgba(0,163,255,0.22)",
          textShadow: "0 0 14px rgba(56,199,255,0.25)",
        }
      : {
          border: "rgba(255, 0, 0, 0.60)",
          bg: "rgba(12, 7, 19, 0.60)",
          glow: "0 0 18px rgba(255,0,0,0.25)",
          textShadow: "0 0 14px rgba(255,0,0,0.22)",
        };
  }, [theme]);

  return (
    <div
      className="w-[150px] h-[50px] flex items-center justify-center rounded-full text-white backdrop-blur-sm"
      style={{
        border: `1px solid ${ui.border}`,
        background: ui.bg,
        boxShadow: ui.glow,
      }}
    >
      <span
        className="text-[30px] font-semibold tracking-wider"
        style={{ textShadow: ui.textShadow }}
      >
        {mm}:{ss}
      </span>
    </div>
  );
}
