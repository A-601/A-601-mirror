// src/pages/Lobby/LobbyMain.jsx
import { useEffect, useMemo } from "react";

import GameBackground from "../../components/common/gameBackground";
import { useAppStore } from "../../store";
import { stopBgm } from "../../utils/bgm";

import LobbyShell from "./LobbyShell";

export default function LobbyMain() {
  const currentStage = useAppStore((s) => s.currentStage);
  const myRole = useAppStore((s) => s.myRole);

  useEffect(() => {
    stopBgm();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    const raf = requestAnimationFrame(() => {
      void document.body.offsetHeight;
      window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const bgStage = useMemo(() => {
    if (currentStage === "morning") return "morning";

    if (currentStage === "night") {
      if (myRole === "ALIEN") return "night_alien";
      if (myRole === "HUMAN") return "night_human";
      if (myRole === "SYSTEM_ENGINEER") return "night_system";
      if (myRole === "VIDEO_ENGINEER") return "night_camera";
      return "night_human";
    }

    return "lobby";
  }, [currentStage, myRole]);

  // ✅ 요구사항: NIGHT && HUMAN 일 때만 GhostCursor(어둠+빛연기) ON
  const showNightFog = useMemo(() => {
    return currentStage === "night" && myRole === "HUMAN";
  }, [currentStage, myRole]);

  return (
    <GameBackground stage={bgStage} showNightFog={showNightFog}>
      <LobbyShell />
    </GameBackground>
  );
}
