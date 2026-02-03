// src/components/InGame/waitingAi.jsx
import { useEffect, useState } from 'react'

export default function WaitingAi() {
    const [logIndex, setLogIndex] = useState(0)

    const logs = [
        '> 변론 데이터 수신 완료...',
        '> 논리 구조 분석 중...',
        '> 감정 패턴 스캔 중...',
        '> 진술 일관성 검증...',
        '> AI 판결 연산 진행 중...',
    ]

    useEffect(() => {
        if (logIndex < logs.length) {
            const timer = setTimeout(() => {
                setLogIndex((prev) => prev + 1)
            }, 800)
            return () => clearTimeout(timer)
        }
    }, [logIndex, logs.length])

    // 스타일 정의 수정
    const containerStyle = {
        width: '800px',
        height: '500px',
        border: '1px solid #ff0000',
        background: 'rgba(10, 0, 0, 0.95)',
        
        // 핵심 수정 부분: fixed 사용
        position: 'fixed', 
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        
        zIndex: 9999, // 가장 위에 보이도록 설정
        overflow: 'hidden',
        fontFamily: "'Courier New', monospace",
        color: '#ff0000',
        boxShadow: '0 0 40px rgba(255, 0, 0, 0.3)',
    };

    const scanLineStyle = {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '3px',
        background: 'linear-gradient(to right, transparent, #ff0000, transparent)',
        animation: 'scanMove 2s linear infinite',
    }

    const gridStyle = {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        backgroundImage: `
            linear-gradient(rgba(255, 0, 0, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 0, 0, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: '30px 30px',
        pointerEvents: 'none',
    }

    const headerStyle = {
        display: 'flex',
        justifyContent: 'space-between',
        padding: '15px 20px',
        borderBottom: '1px solid #880000',
        fontSize: '0.9rem',
    }

    const analysisBoxStyle = {
        height: '280px', // 고정 높이 부여
        margin: '20px',
        padding: '20px',
        border: '1px dashed #880000',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        overflow: 'hidden',
    }

    const logStyle = {
        fontSize: '0.9rem',
        opacity: 0.8,
        animation: 'typeIn 0.3s ease-out forwards',
    }

    const verdictStyle = {
        textAlign: 'center',
        padding: '20px',
        borderTop: '1px solid #880000',
    }

    const verdictTextStyle = {
        fontSize: '1.5rem',
        fontWeight: 'bold',
        animation: 'pulse 1.5s infinite',
        textShadow: '0 0 10px rgba(255, 0, 0, 0.5)',
    }

    return (
        <div style={containerStyle}>
            <style>{`
                @keyframes scanMove {
                    0% { top: 0; }
                    100% { top: 100%; }
                }
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.4; }
                }
                @keyframes typeIn {
                    from { opacity: 0; transform: translateX(-15px); }
                    to { opacity: 0.9; transform: translateX(0); }
                }
            `}</style>

            <div style={scanLineStyle} />
            <div style={gridStyle} />

            <div style={headerStyle}>
                <span>SYSTEM: AI_JUDGE_V4.2</span>
                <span>STATUS: FINALIZING...</span>
            </div>

            <div style={analysisBoxStyle}>
                {logs.slice(0, logIndex).map((log, idx) => (
                    <div key={idx} style={logStyle}>
                        {log}
                    </div>
                ))}
            </div>

            <div style={verdictStyle}>
                <div style={verdictTextStyle}>
                    [ FINAL ANALYZING... ]
                </div>
                <div style={{ fontSize: '0.8rem', marginTop: '10px', opacity: 0.6 }}>
                    AI 심판이 최종 판결을 내리고 있습니다
                </div>
            </div>
        </div>
    )
}