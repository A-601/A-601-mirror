// src/pages/Lobby/stages/StageRouter.jsx

import { useEffect, useMemo, useRef } from "react";
import { useAppStore } from "../../../store";

// 너 프로젝트 경로에 맞춰 수정
import Ending from "../../../components/InGame/ending";
import PirateResult from "../../../components/InGame/pirateResult";
import Roll from "../../../components/InGame/start_roll";
import AiStage from "./AiStage";
import LobbyStage from "./LobbyStage";
import MorningStage from "./MorningStage";
import NightResultStage from "./NightResultStage";
import NightStage from "./NightStage";

// ✅ 추가
import ResultAi from "../../../components/InGame/resultAi";
import WaitingAi from "../../../components/InGame/waitingAi";

import {
  playImpactOnce,
  // ✅ 추가
  playNightBackLoop,
  playNoiseLoop,
  stopNightBackLoop,
  stopNoiseLoop,
} from "../../../utils/sfx";

export default function StageRouter({ roomId }) {
  const currentStage = useAppStore((s) => s.currentStage);
  const myRole = useAppStore((s) => s.myRole);

  const effectiveRole = useMemo(() => myRole ?? "HUMAN", [myRole]);

  // ✅ role 진입 시 impact 1회 재생
  const playedRef = useRef(false);

  useEffect(() => {
    if (currentStage === "role") {
      if (!playedRef.current) {
        playedRef.current = true;
        playImpactOnce();
      }
    } else {
      playedRef.current = false;
    }
  }, [currentStage]);

  // ✅ waiting/judgment: noise loop
  useEffect(() => {
    const isNoiseStage =
      currentStage === "waiting" ||
      currentStage === "judgment" ||
      currentStage === "ai";

    if (isNoiseStage) {
      playNoiseLoop();
    } else {
      stopNoiseLoop();
    }

    return () => {
      stopNoiseLoop();
    };
  }, [currentStage]);

  // ✅ night: myRole이 ALIEN이 아닐 때 night_back loop
  useEffect(() => {
    const shouldPlayNightBack =
      currentStage === "night" && effectiveRole !== "ALIEN";

    if (shouldPlayNightBack) {
      playNightBackLoop();
    } else {
      stopNightBackLoop();
    }

    // 언마운트 안전망
    return () => {
      stopNightBackLoop();
    };
  }, [currentStage, effectiveRole]);

  switch (currentStage) {
    case "role":
      return <Roll roleType={effectiveRole} />;

    case "morning":
      return <MorningStage roomId={roomId} />;

    case "night":
      return <NightStage roomId={roomId} />;

    case "ai":
      return <AiStage roomId={roomId} />;

    // ✅ JUDGMENT
    case "waiting":
      return <WaitingAi />;

    // ✅ AI_RESULT
    case "judgment":
      return <ResultAi />;

    case "pirate":
      return <PirateResult />;

    case "result":
      return <NightResultStage />;

    case "ending":
      return <Ending />;

    case "lobby":
    default:
      return <LobbyStage roomId={roomId} />;
  }
}
