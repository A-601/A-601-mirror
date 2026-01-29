// src/components/InGame/resultAi.jsx
import { useEffect, useMemo, useState } from "react";
import { useAppStore } from "../../store";

import resultImg from "../../assets/ai_result.webp";

export default function ResultAi() {
  const judgeResult = useAppStore((s) => s.judgeResult);
  const [showSummary, setShowSummary] = useState(false);

  useEffect(() => {
    if (!judgeResult) return;
    setShowSummary(false);
    const timer = setTimeout(() => setShowSummary(true), 5000);
    return () => clearTimeout(timer);
  }, [judgeResult]);

  // =========================
  // Loading State
  // =========================
  if (!judgeResult) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <div
          className="
            w-[720px] h-[520px]
            border border-[#ff2a2a]
            shadow-[inset_0_0_30px_12px_rgba(255,0,0,0.25)]
            flex flex-col items-center justify-center
            gap-6
            bg-black/40
          "
        >
          <div className="text-[#ff6666] text-[26px] font-bold tracking-widest animate-pulse">
            AI 판결 분석 중
          </div>
          <div className="text-gray-400 text-[15px] tracking-wide">
            모든 발언과 행동 로그를 종합 분석하고 있습니다…
          </div>
        </div>
      </div>
    );
  }

  // =========================
  // Data Normalize
  // =========================
  const eliminatedNickname = judgeResult?.eliminatedUser?.nickname;
  const executionUser = String(judgeResult?.executionUser ?? "").trim();
  const summary = Array.isArray(judgeResult?.summary)
    ? judgeResult.summary
    : [];

  const titleName = useMemo(() => {
    if (eliminatedNickname) return eliminatedNickname;
    if (executionUser) return executionUser;
    return "알 수 없는 플레이어";
  }, [eliminatedNickname, executionUser]);

  // =========================
  // Render
  // =========================
  return (
    <div className="flex flex-col items-center justify-center h-full gap-8">
      <div
        className="
          relative
          w-[720px] h-[520px]
          border border-[#ff2a2a]
          shadow-[inset_0_0_30px_12px_rgba(255,0,0,0.25)]
          bg-gradient-to-b from-black/70 to-black/40
          flex flex-col items-center
          overflow-hidden
        "
      >
        {/* 상단 AI 이미지 */}
        <img
          src={resultImg}
          alt="AI Result"
          className="w-[420px] mt-8 object-contain drop-shadow-[0_0_25px_rgba(255,0,0,0.45)]"
        />

        {/* 판결 문구 */}
        <div className="mt-6 text-center space-y-2">
          <div className="text-white text-[30px] font-extrabold tracking-wide animate-fadeIn">
            {titleName}
          </div>
          <div className="text-[#ff2a2a] text-[34px] font-extrabold tracking-widest animate-pulse">
            추방 결정
          </div>
        </div>

        {/* 요약 */}
        {showSummary && summary.length > 0 && (
          <div
            className="
              absolute bottom-6
              w-[640px]
              bg-black/60 backdrop-blur
              border border-white/10
              rounded-lg
              px-6 py-4
              animate-fadeIn
            "
          >
            <div className="text-white/90 font-semibold mb-3 tracking-wide">
              ▸ AI 판결 근거
            </div>

            <ul className="space-y-2 text-[14px] text-gray-300 leading-relaxed">
              {summary.map((item, index) => (
                <li
                  key={index}
                  className="flex gap-2 animate-fadeIn"
                  style={{ animationDelay: `${index * 0.15}s` }}
                >
                  <span className="text-[#ff2a2a] font-bold">•</span>
                  <span>{String(item ?? "").trim()}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
