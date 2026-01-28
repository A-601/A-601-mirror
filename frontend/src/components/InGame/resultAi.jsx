// src/components/InGame/resultAi.jsx
import { useState, useEffect } from 'react'
import resultImg from '../../assets/ai_result.webp'

export default function ResultAi() {
  const [judgeResult, setJudgeResult] = useState(null)

  // ✅ 판결 결과 이벤트 리스너
  useEffect(() => {
    const handleJudgeResult = (event) => {
      console.log('[ResultAi] 판결 결과 수신:', event.detail)
      setJudgeResult(event.detail)
    }

    window.addEventListener('judge-result', handleJudgeResult)
    return () => window.removeEventListener('judge-result', handleJudgeResult)
  }, [])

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

        {/* 판결 결과 텍스트 */}
        <div className="text-white text-center px-8">
          {judgeResult ? (
            <>
              <div className="text-[24px] font-bold mb-3">
                {judgeResult.eliminatedUser?.nickName || judgeResult.eliminatedUser?.nickname || '알 수 없음'}님이 처형되었습니다.
              </div>
              {judgeResult.confidence && (
                <div className="text-[18px] text-red-300 mb-2">
                  확신도: {(judgeResult.confidence * 100).toFixed(1)}%
                </div>
              )}
              {judgeResult.summary && (
                <div className="text-[16px] text-gray-300 leading-relaxed">
                  {judgeResult.summary}
                </div>
              )}
            </>
          ) : (
            <div className="text-[22px] font-semibold">
              판결 결과를 기다리는 중...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
