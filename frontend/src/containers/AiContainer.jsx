// src/components/InGame/AiContainer.jsx
import { useState, useCallback } from 'react'
import SpeechRecognition from 'react-speech-recognition'
import { useAppStore } from '../store'
import { gameService } from '../api/services/game.service'

import SpeakAi from '../components/InGame/speakAi'
import WriteAi from '../components/InGame/writeAi'
import Timer from '../components/InGame/Timer'
import WaitingAi from '../components/InGame/waitingAi'
import ResultAi from '../components/InGame/resultAi'

export default function AiContainer() {
  const [view, setView] = useState('main') // 'main' | 'speak' | 'write' | 'waiting' | 'result'

  const panelBtnClass = `
    w-[500px] h-[600px]
    border border-[#ff0000]
    shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
    text-white text-[20px] font-semibold
    tracking-wide
    transition-all
    hover:shadow-[0_0_20px_rgba(255,0,0,0.6)]
    hover:scale-105
    active:scale-95
  `

  const phaseSeconds = useAppStore((s) => s.phaseSeconds)
  const currentTurn = useAppStore((s) => s.currentTurn)
  const roomId = useAppStore((s) => s.roomId)

  const handleExpire = useCallback(async () => {
    // ✅ 이미 waiting/result면 아무것도 하지 않음 (중복 전환 방지)
    if (view === 'waiting' || view === 'result') return

    try {
      SpeechRecognition.stopListening()
    } catch {
      // ignore
    }

    const writeText = (sessionStorage.getItem('writeText') || '').trim()
    const speakText = (sessionStorage.getItem('speakText') || '').trim()

    console.log('[AI RESULT] writeText:', writeText)
    console.log('[AI RESULT] speakText:', speakText)

    // ✅ 변론 제출 (writeText 우선, 없으면 speakText)
    const defenseText = writeText || speakText || '변론 없음'

    console.log('[AI] 제출 전 체크:', { roomId, currentTurn, defenseText })

    if (roomId && currentTurn) {
      const result = await gameService.submitDefense(roomId, currentTurn, defenseText)
      if (result.success) {
        console.log('[AI] 변론 제출 성공:', result.data)
      } else {
        console.error('[AI] 변론 제출 실패:', result.error)
      }
    } else {
      console.error('[AI] 변론 제출 불가:', { roomId, currentTurn })
    }

    setView('waiting')
  }, [view, currentTurn, roomId])

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center">
      <div className="mt-[40px] mb-[30px]">
        <Timer initialSeconds={phaseSeconds} onExpire={handleExpire} />
      </div>

      <div className="relative flex items-center justify-center w-full flex-1">
        {view === 'main' && (
          <>
            <button
              onClick={() => setView('speak')}
              className={`${panelBtnClass} absolute left-[calc(50%-520px)]`}
            >
              탄원서 제출하기
            </button>

            <button
              onClick={() => setView('write')}
              className={`${panelBtnClass} absolute right-[calc(50%-520px)]`}
            >
              직접 변론하기
            </button>
          </>
        )}

        {view === 'speak' && <SpeakAi onBack={() => setView('main')}
         />}
        {view === 'write' && <WriteAi onBack={() => setView('main')} />}

        {/* ✅ 타이머 종료 후에는 waiting만 */}
        {view === 'waiting' && <WaitingAi onNext={() => setView('result')} />}

        {/* ✅ waiting에서 버튼 누르면 result만 */}
        {view === 'result' && <ResultAi />}
      </div>
    </div>
  )
}
