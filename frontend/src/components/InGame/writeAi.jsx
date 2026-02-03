// src/components/InGame/WriteAi.jsx
import { useEffect, useState } from 'react'

// 배경 이미지 임포트
import AiImg from '../../assets/ai_pulse.webp';

export default function WriteAi() {
    const [text, setText] = useState('')

    // 타이머 만료 시 AiContainer가 읽을 수 있도록 계속 저장
    useEffect(() => {
        sessionStorage.setItem('writeText', text)
    }, [text])

    // 스타일 정의
    const cardStyle = {
        width: '750px',
        height: '500px',
        border: '1px solid #ff0000',
        background: 'rgba(20, 0, 0, 0.9)',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 0 15px rgba(255, 0, 0, 0.2)',
        fontFamily: "'Orbitron', sans-serif",
        color: '#ff0000',
        position: 'relative', // 배경 배치를 위해 추가
        overflow: 'hidden',
    }

    const headerStyle = {
        fontSize: '1.2rem',
        fontWeight: 'bold',
        borderBottom: '2px solid #ff0000',
        paddingBottom: '10px',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
    }

    const textareaStyle = {
        flexGrow: 1,
        background: 'rgba(0, 0, 0, 0.5)',
        border: '1px solid #880000',
        color: '#ff0000',
        padding: '15px',
        resize: 'none',
        outline: 'none',
        fontFamily: 'inherit',
    }

    const submitBtnStyle = {
        marginTop: '20px',
        padding: '15px',
        background: 'transparent',
        border: '1px solid #ff0000',
        color: '#ff0000',
        cursor: 'pointer',
        fontWeight: 'bold',
        transition: '0.3s',
    }

    return (
        <div style={cardStyle}>
            {/* 회전하는 배경 이미지 추가 */}
            <img 
                src={AiImg} 
                alt="AI background" 
                style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    width: '120%', // 회전 반경 고려
                    height: 'auto',
                    opacity: 0.35, 
                    pointerEvents: 'none',
                    zIndex: 0,
                    filter: 'grayscale(1) contrast(1.2)',
                    animation: 'spinRight 20s linear infinite' // 오른쪽으로 회전
                }}
            />

            {/* 폰트 및 애니메이션 정의 */}
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');
                @keyframes spinRight {
                    from {
                        transform: translate(-50%, -50%) rotate(0deg);
                    }
                    to {
                        transform: translate(-50%, -50%) rotate(360deg);
                    }
                }
                .writeai-textarea::placeholder {
                    font-family: 'Orbitron', sans-serif;
                    color: #880000;
                }
            `}</style>

            {/* 헤더 */}
            <div style={headerStyle}>
                <span>[ 텍스트 탄원 ]</span>
                <span>TYPE: TXT</span>
            </div>

            {/* 설명 */}
            <p style={{ fontSize: '0.8rem', marginBottom: '15px' }}>
                논리적 결백을 텍스트로 증명하십시오.
            </p>

            {/* 텍스트 입력 영역 */}
            <textarea
                className="writeai-textarea"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="결백의 근거를 입력하세요..."
                style={textareaStyle}
            />

            {/* 상태 표시 */}
            <div style={{ fontSize: '0.7rem', color: '#880000', marginTop: '5px' }}>
                AI 분석기 대기 중...
            </div>


        </div>
    )
}
