// src/pages/Lobby/stages/NightResultStage.jsx
import { useMemo } from "react";
import { useAppStore } from "../../../store";

import alienWinVideo from "../../../assets/alienwin.mp4";

export default function NightResultStage() {
  const scenario = useAppStore((s) => s.nightResultScenario);
  const reason = useAppStore((s) => s.nightResultReason);
  const deadUserId = useAppStore((s) => s.nightResultUserId);
  const deadUserName = useAppStore((s) => s.nightResultUserName);

  const isAlienKill = useMemo(
    () => String(reason ?? "").trim() === "ALIENKILL",
    [reason],
  );

  const message = useMemo(() => {
    // 1,3: scenario 그대로
    if (!isAlienKill) {
      return String(scenario ?? "").trim() || "평화로운 밤이 지나갔습니다.";
    }

    // 2: 영상 + scenario + 이름
    const base =
      String(scenario ?? "").trim() ||
      "지난 밤, 외계인에게 습격당해 사망자가 발생했습니다.";
    const name = String(deadUserName ?? "").trim();
    const uid = String(deadUserId ?? "").trim();

    if (name) return `${base}\n사망자: ${name}`;
    if (uid) return `${base}\n사망자: Player${uid}`;
    return base;
  }, [isAlienKill, scenario, deadUserName, deadUserId]);

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className="
          relative
          w-[700px] h-[500px]
          border border-[#ff0000]
          shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
          overflow-hidden
          flex flex-col
          px-6 py-8
        "
      >
        {/* ✅ 케이스 2만 영상 */}
        {isAlienKill && (
          <div className="relative z-0 w-full flex justify-center">
            <video
              src={alienWinVideo}
              className="w-[420px] max-h-[340px] object-contain"
              autoPlay
              playsInline
              muted
            />
          </div>
        )}

        {/* 텍스트 */}
        <div className="relative z-10 mt-auto text-center text-white text-[22px] font-semibold tracking-wide whitespace-pre-line">
          {message}
        </div>
      </div>
    </div>
  );
}
