// src/pages/Lobby/LobbyMain.jsx
import { useEffect, useMemo, useState } from "react";

import GameBackground from "../../components/common/gameBackground";
import { useAppStore } from "../../store";
import { stopBgm } from "../../utils/bgm";

import LobbyShell from "./LobbyShell";

export default function LobbyMain() {
  const currentStage = useAppStore((s) => s.currentStage);
  const myRole = useAppStore((s) => s.myRole);

  // ✅✅✅ 죽음 여부(로컬 유저)
  const myUserId = useAppStore((s) => s.myUserId); // 만약 스토어에 없으면 아래 주석 참고
  const deadUserIds = useAppStore((s) => s.deadUserIds);

  const isMeDead = useMemo(() => {
    const me = String(myUserId ?? "").trim();
    if (!me) return false;
    return (deadUserIds || []).includes(me);
  }, [myUserId, deadUserIds]);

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

  // ✅✅✅ night 인트로 3초 완료 여부
  const [nightIntroDone, setNightIntroDone] = useState(false);

  useEffect(() => {
    if (currentStage !== "night") {
      setNightIntroDone(false);
      return;
    }

    setNightIntroDone(false);

    const t = setTimeout(() => setNightIntroDone(true), 3000);
    return () => clearTimeout(t);
  }, [currentStage]);

  // ✅✅✅ 요구사항:
  // - NIGHT && (HUMAN/PIRATE)
  // - 인트로 3초 후 ON
  // - 단, 죽은 사람은 OFF
  const showNightFog = useMemo(() => {
    if (isMeDead) return false;

    const role = String(myRole ?? "")
      .trim()
      .toUpperCase();
    const isHumanOrPirate = role === "HUMAN" || role === "PIRATE";

    return currentStage === "night" && isHumanOrPirate && nightIntroDone;
  }, [currentStage, myRole, nightIntroDone, isMeDead]);

  return (
    <div style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
      <GameBackground stage={bgStage} showNightFog={showNightFog}>
        {/* LobbyShell 자체가 fixed로 뜰 것이므로 여기서는 위치만 잡아줌 */}
        <LobbyShell />
      </GameBackground>
    </div>
  );
}
