// src/pages/Lobby/stages/StageRouter.jsx

import { useMemo } from "react";
import { useAppStore } from "../../../store";

// 너 프로젝트 경로에 맞춰 수정
import Ending from "../../../components/InGame/ending";
import PirateResult from "../../../components/InGame/pirateResult";
import Roll from "../../../components/InGame/roll";
import AiStage from "./AiStage";
import LobbyStage from "./LobbyStage";
import MorningStage from "./MorningStage";
import NightResultStage from "./NightResultStage";
import NightStage from "./NightStage";

// ✅ 추가
import ResultAi from "../../../components/InGame/resultAi";
import WaitingAi from "../../../components/InGame/waitingAi";

export default function StageRouter({ roomId }) {
  const currentStage = useAppStore((s) => s.currentStage);
  const myRole = useAppStore((s) => s.myRole);

  const effectiveRole = useMemo(() => myRole ?? "HUMAN", [myRole]);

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
