// src/components/InGame/resultAi.jsx
import { useState, useEffect } from 'react'
import { useAppStore } from '../../store'
import resultImg from '../../assets/ai_result.webp'

export default function ResultAi() {
  // ✅ store에서 직접 가져오기
  const judgeResult = useAppStore((state) => state.judgeResult)
  const [showSummary, setShowSummary] = useState(false)

  // ✅ judgeResult가 변경되면 5초 후 summary 표시
  useEffect(() => {
    if (judgeResult?.eliminatedUser) {
      // console.log('📍 ResultAi: judgeResult 받음', judgeResult)
      setShowSummary(false) // 먼저 숨김
      const timer = setTimeout(() => {
        // console.log('⏰ 5초 경과, summary 표시')
        setShowSummary(true)
      }, 5000)

      return () => clearTimeout(timer)
    }
  }, [judgeResult])

  // ✅ judgeResult가 없으면 아무것도 렌더링하지 않음
  if (!judgeResult) {
    return (
      <div className="flex flex-col items-center gap-6">
        <div className="w-[700px] h-[500px] border border-[#ff0000] shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)] flex flex-col items-center justify-center">
          <div className="text-white text-[22px] font-semibold tracking-wide animate-pulse">
            판결 결과를 불러오는 중...
          </div>
        </div>
      </div>
    )
  }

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
        <div className="text-center space-y-4 px-8">
          <div className="text-white text-[28px] font-bold tracking-wide animate-fadeIn">
            {judgeResult.eliminatedUser.nickname}님이
          </div>
          <div className="text-[#ff0000] text-[32px] font-bold tracking-wide animate-pulse">
            사망했습니다.
          </div>

          {/* ✅ 5초 후에만 summary 표시 */}
          {showSummary && judgeResult.summary && judgeResult.summary.length > 0 && (
            <div className="text-gray-300 text-[15px] mt-6 leading-relaxed space-y-3 max-w-[600px] mx-auto animate-fadeIn">
              {judgeResult.summary.map((item, index) => (
                <p key={index} className="text-left">
                  • {item}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}