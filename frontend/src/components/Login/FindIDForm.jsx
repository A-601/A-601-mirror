import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { findidManager } from '../../hooks/user/findidManager'

const UI = {
    title: {
        text: '아이디 찾기',
        style: {
            color: '#FFFFFF',
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            lineHeight: '1.1',
            letterSpacing: '-0.02em',
        },
        // mb-10을 유지하면서 정렬을 유연하게 변경
        className: 'text-left mb-10 text-4xl sm:text-5xl md:text-6xl lg:text-[77.71px]',
    },

    field: {
        
        maxWidth: 460, 
        height: 68.94,
        radius: 18.8,
    },

    duo: {
        inputH: 68.94,
        buttonH: 62.67,
        gap: 12, // 간격을 조금 더 넓혔습니다
        radius: 18.8,
    },

    input: {
        bg: '#261046',
        text: '#FFFFFF',
        placeholder: '#FFFFFF',
        border: 'rgba(255,255,255,0.08)',
        font: {
            family: 'Poppins, sans-serif',
            weight: 500,
            size: '18.29px',
        },
    },

    gradient: {
        left: '#501794',
        right: '#3E70A1',
    },

    smallButton: {
        textColor: '#FFFFFF',
        font: {
            family: 'Poppins, sans-serif',
            weight: 500,
            size: '16px',
        },
    },

    divider: {
        color: '#727272',
        maxWidth: 600,
        marginTop: 24,
        marginBottom: 24,
    },

    resultBox: {
        maxWidth: 600,
        height: 68.94,
        radius: 18.8,
        textColor: '#FFFFFF',
        font: {
            family: 'Poppins, sans-serif',
            weight: 500,
            size: '20px',
        },
        align: 'center',
        paddingX: 20,
        marginTop: 6,
    },

    error: {
        color: '#FFFFFF',
        fontSize: '14px',
        marginBottom: 12,
    },
}

export default function FindIdForm() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [code, setCode] = useState('')
    const [sendCodeLoading, setSendCodeLoading] = useState(false)
    const [verifyLoading, setVerifyLoading] = useState(false)
    const [error, setError] = useState('')
    const [foundId, setFoundId] = useState('')
    const [showResult, setShowResult] = useState(false)

    // 뷰포트 기반 스케일 계산
    const [scale, setScale] = useState(1)
    const baseWidth = 600
    const baseHeight = 800

    useEffect(() => {
        const updateScale = () => {
            const scaleX = window.innerWidth / baseWidth
            const scaleY = window.innerHeight / baseHeight
            const newScale = Math.min(1, scaleX, scaleY)
            setScale(newScale)
        }
        updateScale()
        window.addEventListener('resize', updateScale)
        return () => window.removeEventListener('resize', updateScale)
    }, [])

    const isValidEmail = (value) => {
        const v = (value ?? '').trim()
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    }

    const duoInputStyle = {
        flex: 1,
        minWidth: 0,
        height: `${UI.duo.inputH}px`,
        borderRadius: `${UI.duo.radius}px`,
    }

    const duoButtonStyle = {
        flexShrink: 0,
        width: '25%', // 가로가 넓어졌으므로 버튼 비율을 살짝 줄였습니다
        minWidth: '110px',
        height: `${UI.duo.buttonH}px`,
        borderRadius: `${UI.duo.radius}px`,
    }

    const inputBaseStyle = {
        backgroundColor: UI.input.bg,
        color: UI.input.text,
        border: `1px solid ${UI.input.border}`,
        fontFamily: UI.input.font.family,
        fontWeight: UI.input.font.weight,
        fontSize: UI.input.font.size,
        paddingLeft: '20px',
        paddingRight: '20px',
    }

    const gradientBoxStyle = (font) => ({
        background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
        color: UI.smallButton.textColor,
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: font.size,
        border: 'none',
    })

    const onGoLogin = () => navigate('/login')

    const onSendCode = async () => {
        setError('')
        setShowResult(false)
        setFoundId('')
        const trimmedEmail = email.trim()
        if (!trimmedEmail) return setError('이메일을 입력해주세요.')
        if (!isValidEmail(trimmedEmail)) return setError('이메일 형식이 올바르지 않습니다.')

        try {
            setSendCodeLoading(true)
            await findidManager.sendEmailCode(trimmedEmail)
            setCode('')
            setError('인증 코드가 전송되었습니다.')
        } catch (err) {
            setError(err?.message || '인증 코드를 전송하지 못했습니다.')
        } finally {
            setSendCodeLoading(false)
        }
    }

    const onVerifyCode = async () => {
        setError('')
        setShowResult(false)
        setFoundId('')
        const trimmedEmail = email.trim()
        const trimmedCode = code.trim()

        if (!trimmedEmail) return setError('이메일을 먼저 입력해주세요.')
        if (!isValidEmail(trimmedEmail)) return setError('이메일 형식이 올바르지 않습니다.')
        if (!trimmedCode) return setError('인증 코드를 입력해주세요.')

        try {
            setVerifyLoading(true)
            const loginId = await findidManager.findLoginIdByCode({ email: trimmedEmail, code: trimmedCode })
            setFoundId(loginId)
            setShowResult(true)
            setError('')
        } catch (err) {
            setError(err?.message || '아이디 찾기에 실패했습니다.')
            setShowResult(false)
            setFoundId('')
        } finally {
            setVerifyLoading(false)
        }
    }

    return (
        // items-start를 유지하되 전체적인 max-width를 조절합니다.
        <div
            className="flex flex-col items-center w-full px-4 overflow-y-auto"
            style={{
                transform: `scale(${scale})`,
                transformOrigin: 'top center',
            }}
        >
            <div
                className={UI.title.className}
                style={{ ...UI.title.style, width: '100%', maxWidth: `${UI.field.maxWidth}px`, marginBottom: "60px" }}
            >
                {UI.title.text}
            </div>

            {/* 폼 컨테이너: w-full과 max-width 설정을 통해 가로로 늘어납니다. */}
            <div className="flex flex-col gap-5 w-full" style={{ maxWidth: `${UI.field.maxWidth}px` }}>
                
                {/* 이메일 입력 섹션 */}
                <div className="flex items-center w-full" style={{ gap: `${UI.duo.gap}px` }}>
                    <input
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value)
                            setShowResult(false)
                            setFoundId('')
                        }}
                        placeholder="이메일을 입력해주세요."
                        autoComplete="email"
                        className="block outline-none transition focus:ring-2 focus:ring-white/20"
                        style={{ ...duoInputStyle, ...inputBaseStyle }}
                    />
                    <button
                        type="button"
                        onClick={onSendCode}
                        disabled={sendCodeLoading || !email}
                        className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.95] transition"
                        style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor: 'pointer' }}
                    >
                        {sendCodeLoading ? '...' : '코드 전송'}
                    </button>
                </div>

                {error && (
                    <div style={{ color: UI.error.color, fontSize: UI.error.fontSize, fontFamily: 'Poppins, sans-serif' }}>
                        {error}
                    </div>
                )}

                {/* 인증코드 입력 섹션 */}
                <div className="flex items-center w-full" style={{ gap: `${UI.duo.gap}px` }}>
                    <input
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="인증 코드를 입력해주세요."
                        className="block outline-none transition focus:ring-2 focus:ring-white/20"
                        style={{ ...duoInputStyle, ...inputBaseStyle }}
                    />
                    <button
                        type="button"
                        onClick={onVerifyCode}
                        disabled={verifyLoading || !email || !code}
                        className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.95] transition"
                        style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor: 'pointer' }}
                    >
                        {verifyLoading ? '...' : '확인'}
                    </button>
                </div>

                {/* 결과 표시 */}
                {showResult && (
                    <div
                        style={{
                            width: '100%',
                            height: `${UI.resultBox.height}px`,
                            borderRadius: `${UI.resultBox.radius}px`,
                            background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
                            color: UI.resultBox.textColor,
                            fontFamily: UI.resultBox.font.family,
                            fontWeight: UI.resultBox.font.weight,
                            fontSize: UI.resultBox.font.size,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            userSelect: 'text',
                            marginTop: '10px'
                        }}
                    >
                        아이디 : &nbsp;<strong>{foundId}</strong>
                    </div>
                )}

                <div
                    style={{
                        width: '100%',
                        height: '1.5px',
                        backgroundColor: UI.divider.color,
                        margin: `${UI.divider.marginTop}px 0`,
                        opacity: 0.3
                    }}
                />

                <button
                    type="button"
                    onClick={onGoLogin}
                    className="w-full select-none active:scale-[0.98] transition"
                    style={{
                        height: `${UI.field.height}px`,
                        borderRadius: `${UI.field.radius}px`,
                        background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
                        color: '#FFFFFF',
                        fontFamily: 'Poppins, sans-serif',
                        fontWeight: 600,
                        fontSize: '20px',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    로그인하러 가기
                </button>
            </div>

            <style>{`
                input::placeholder {
                    color: ${UI.input.placeholder};
                    font-family: ${UI.input.font.family};
                    opacity: 0.5;
                }
            `}</style>
        </div>
    )
}