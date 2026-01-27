// src/components/InGame/resultAi.jsx
import resultImg from '../../assets/ai_result.webp'

export default function ResultAi() {
  const panelClass = `
    w-[700px] h-[500px]
    border border-[#ff0000]
    shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
    flex flex-col items-center justify-center
    gap-6
    relative
    overflow-hidden
  `

  return (
    <div className="flex flex-col items-center gap-6">
      <div className={panelClass}>
        {/* 이미지 */}
        <img
          src={resultImg}
          alt="AI Result"
          className="w-[420px] h-auto object-contain"
        />

        {/* 이미지 아래 텍스트 */}
        <div className="text-white text-[22px] font-semibold tracking-wide">
          ~~가 사망했습니다.
        </div>
      </div>
    </div>
  )
}
