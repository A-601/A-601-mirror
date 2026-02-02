// src/components/InGame/speakAi.jsx
import { useCallback, useEffect, useState } from 'react'
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition'

// 배경 이미지 임포트 (경로는 프로젝트 구조에 맞게 조정하세요)
import AiImg from '../../assets/ai_pulse.webp';

export default function SpeakAi() {
    const [isListening, setIsListening] = useState(false)

    const {
        transcript,
        resetTranscript,
        browserSupportsSpeechRecognition,
        isMicrophoneAvailable,
    } = useSpeechRecognition()

    useEffect(() => {
        sessionStorage.setItem('speakText', (transcript || '').trim())
    }, [transcript])

    const startAutoListening = useCallback(async () => {
        if (!browserSupportsSpeechRecognition) return
        if (!isMicrophoneAvailable) return

        resetTranscript()
        try {
            await SpeechRecognition.startListening({ continuous: true, language: 'ko-KR' })
            setIsListening(true)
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

    // 스타일 정의
    const cardStyle = {
        width: '600px',
        height: '550px',
        border: '1px solid #ff0000',
        background: 'rgba(20, 0, 0, 0.9)',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 0 15px rgba(255, 0, 0, 0.2)',
        fontFamily: "'Orbitron', sans-serif",
        color: '#ff0000',
        position: 'relative', // 배경 이미지 배치를 위해 추가
        overflow: 'hidden',    // 이미지가 넘치지 않게 추가
    }

    const headerStyle = {
        fontSize: '1.2rem',
        fontWeight: 'bold',
        borderBottom: '2px solid #ff0000',
        paddingBottom: '10px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        position: 'relative',
        zIndex: 1, // 텍스트를 이미지 위로
    }

    const voiceAreaStyle = {
        flexGrow: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        border: '1px dashed rgba(136, 0, 0, 0.5)',
        marginBottom: '10px',
        position: 'relative',
        zIndex: 1, // 텍스트를 이미지 위로
        backgroundColor: 'rgba(0, 0, 0, 0.3)', // 가독성을 위한 살짝 어두운 배경
        backdropFilter: 'blur(2px)',           // 배경 이미지 은은하게 블러
    }

    const submitBtnStyle = {
        marginTop: '20px',
        padding: '15px',
        background: 'transparent',
        border: '1px solid #ff5555',
        color: '#ff0000',
        cursor: 'pointer',
        fontWeight: 'bold',
        transition: '0.3s',
        position: 'relative',
        zIndex: 1,
    }

    const barStyle = (delay) => ({
        width: '4px',
        background: '#ff0000',
        animation: 'wave 1s ease-in-out infinite',
        animationDelay: delay,
    })

    return (
        <div style={cardStyle}>
            {/* 배경 이미지 추가 */}
            <img 
                src={AiImg} 
                alt="AI background" 
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '120%',
                    height: 'auto',
                    opacity: 0.55, // 은은하게 깔리도록 투명도 조절
                    pointerEvents: 'none',
                    zIndex: 0,
                    filter: 'grayscale(1) contrast(1.2)', // 분위기에 맞춰 흑백/대비 조절
                    animation: 'spinRight 20s linear infinite'
                }}
            />

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
                @keyframes wave {
                    0%, 100% { height: 10px; }
                    50% { height: 50px; }
                }
                @keyframes spinRight {
                    from {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                }
            `}</style>

            <div style={headerStyle}>
                <span>[ 음성 증언 ]</span>
                <span>TYPE: AUDIO</span>
            </div>

            <p style={{ fontSize: '0.8rem', marginBottom: '15px', position: 'relative', zIndex: 1 }}>
                목소리의 파형을 통해 진실을 분석합니다.
            </p>

            <div style={voiceAreaStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', height: '60px' }}>
                    <div style={barStyle('0.1s')} />
                    <div style={barStyle('0.3s')} />
                    <div style={barStyle('0.2s')} />
                    <div style={barStyle('0.4s')} />
                    <div style={barStyle('0.1s')} />
                    <div style={barStyle('0.5s')} />
                </div>
                <span style={{ marginTop: '20px', fontSize: '0.9rem' }}>
                    {isListening ? 'RECORDING...' : 'WAITING...'}
                </span>
                
                {transcript && (
                    <div style={{
                        marginTop: '15px',
                        padding: '10px',
                        fontSize: '0.8rem',
                        color: '#ff0000',
                        maxHeight: '100px',
                        overflow: 'auto',
                        textAlign: 'center',
                    }}>
                        {transcript}
                    </div>
                )}
            </div>

            <div style={{ fontSize: '0.7rem', color: '#880000', marginTop: '5px', position: 'relative', zIndex: 1 }}>
                주파수 변동성 감지 모드 활성
            </div>


        </div>
    )
}