// src/components/InGame/speakAi.jsx
import { useCallback, useEffect, useState } from 'react'
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition'
import aiImg from '../../assets/ai_pulse.webp'

export default function SpeakAi({ onBack }) {
    const [isListening, setIsListening] = useState(false)

    const {
        transcript,
        resetTranscript,
        browserSupportsSpeechRecognition,
        isMicrophoneAvailable,
    } = useSpeechRecognition()

    const btnClass = `
        w-[240px] h-[60px]
        border border-[#ff0000]
        shadow-[inset_0_0_18px_6px_rgba(255,0,0,0.22)]
        text-white text-[18px] font-semibold
        transition-all
        hover:shadow-[0_0_18px_rgba(255,0,0,0.55)]
        hover:scale-105
        active:scale-95
    `

    const panelClass = `
        w-[700px] h-[500px]
        border border-[#ff0000]
        shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
        flex items-center justify-center
        relative
        overflow-hidden
    `

    // transcript를 계속 저장 (Timer 만료 시 AiContainer가 읽음)
    useEffect(() => {
        sessionStorage.setItem('speakText', (transcript || '').trim())
    }, [transcript])

    // SpeakAi가 뜨면 바로 인식 시작
    const startAutoListening = useCallback(async () => {
        if (!browserSupportsSpeechRecognition) {
        console.warn('[STT] 브라우저 미지원')
        return
        }
        if (!isMicrophoneAvailable) {
        console.warn('[STT] 마이크 사용 불가/권한 없음')
        return
        }

        resetTranscript()
        try {
        await SpeechRecognition.startListening({ continuous: true, language: 'ko-KR' })
        setIsListening(true)
        console.log('[STT] listening started (auto)')
        } catch (e) {
        console.error('[STT] startListening failed:', e)
        }
    }, [browserSupportsSpeechRecognition, isMicrophoneAvailable, resetTranscript])

    useEffect(() => {
        startAutoListening()
        return () => {
        SpeechRecognition.stopListening()
        setIsListening(false)
        }
    }, [startAutoListening])

    return (
        <div className="flex flex-col items-center gap-6">
        <div className={panelClass}>
            <img src={aiImg} alt="AI" className="w-[700px] h-auto object-contain" />

            {/* 자막 표시 */}
            <div
            className="
                absolute bottom-0 left-0 right-0
                bg-black/55
                border-t border-[#ff0000]/40
                p-3
                text-white text-[14px]
            "
            >
            <div className="text-[#ff0000] font-semibold mb-1">
                {isListening ? '음성 인식 중...' : '음성 인식 대기'}
            </div>
            <div className="whitespace-pre-wrap">{transcript || '말해보세요.'}</div>
            </div>
        </div>

        {/* 제출 버튼 제거, 뒤로가기만 유지 */}
        <div className="flex items-center gap-4">
            <button
            className={btnClass}
            onClick={() => {
                SpeechRecognition.stopListening()
                setIsListening(false)
                onBack?.()
            }}
            >
            뒤로가기
            </button>
        </div>
        </div>
    )
}
