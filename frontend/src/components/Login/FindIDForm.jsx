// src/components/Login/FindIdForm.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { findidManager } from '../../hooks/user/findidManager'

const UI = {
    title: {
        text: '아이디 찾기',
        style: {
        color: '#FFFFFF',
        fontFamily: 'Poppins, sans-serif',
        fontWeight: 700,
        fontSize: '77.71px',
        lineHeight: '1.1',
        letterSpacing: '-0.02em',
        },
        className: 'text-left mb-10',
    },

    field: {
        width: 460,
        height: 68.94,
        radius: 18.8,
    },

    duo: {
        inputW: 317,
        inputH: 68.94,
        buttonW: 134,
        buttonH: 62.67,
        gap: 9,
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
        width: 460,
        marginTop: 18,
        marginBottom: 18,
    },

    resultBox: {
        width: 460,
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

    const isValidEmail = (value) => {
        const v = (value ?? '').trim()
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    }

    const duoInputStyle = {
        width: `${UI.duo.inputW}px`,
        height: `${UI.duo.inputH}px`,
        borderRadius: `${UI.duo.radius}px`,
    }

    const duoButtonStyle = {
        width: `${UI.duo.buttonW}px`,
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

    const onGoLogin = () => {
        navigate('/login')
    }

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
        } catch(err) {
            setError(err?.message || '아이디 찾기에 실패했습니다.')
            setShowResult(false)
            setFoundId('')
        } finally {
            setVerifyLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center">
        <div
            className={UI.title.className}
            style={{ ...UI.title.style, width: `${UI.field.width}px` }}
        >
            {UI.title.text}
        </div>

        <div className="grid gap-4 justify-items-center">
            {/* 이메일 + 코드 전송 */}
            <div
            style={{
                width: `${UI.field.width}px`,
                display: 'flex',
                alignItems: 'center',
                gap: `${UI.duo.gap}px`,
            }}
            >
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
                className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
                style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor:'pointer' }}
            >
                {sendCodeLoading ? '전송 중...' : '코드 전송'}
            </button>
            </div>

            {error && (
            <div
            style={{
                width: `${UI.field.width}px`,
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginBottom: `${UI.error.marginBottom}px`,
                fontFamily: 'Poppins, sans-serif',
            }}
            >
            {error}
            </div>
        )}

            {/* 코드 + 확인 */}
            <div
            style={{
                width: `${UI.field.width}px`,
                display: 'flex',
                alignItems: 'center',
                gap: `${UI.duo.gap}px`,
            }}
            >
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
                className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
                style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor:'pointer', }}
            >
                {verifyLoading ? '확인 중...' : '확인'}
            </button>
            </div>

            {/* 결과 아이디 */}
            {showResult && (
            <div
                style={{
                width: `${UI.resultBox.width}px`,
                height: `${UI.resultBox.height}px`,
                borderRadius: `${UI.resultBox.radius}px`,
                background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
                color: UI.resultBox.textColor,
                fontFamily: UI.resultBox.font.family,
                fontWeight: UI.resultBox.font.weight,
                fontSize: UI.resultBox.font.size,
                display: 'flex',
                alignItems: 'center',
                justifyContent: UI.resultBox.align === 'left' ? 'flex-start' : 'center',
                paddingLeft: UI.resultBox.align === 'left' ? `${UI.resultBox.paddingX}px` : undefined,
                paddingRight: UI.resultBox.align === 'left' ? `${UI.resultBox.paddingX}px` : undefined,
                userSelect: 'text',
                marginTop: `${UI.resultBox.marginTop}px`,
                }}
            >
                아이디 : &nbsp;<strong>{foundId}</strong>
            </div>
            )}

            {/* Divider */}
            <div
            style={{
                width: `${UI.divider.width}px`,
                height: '1.5px',
                backgroundColor: UI.divider.color,
                marginTop: `${UI.divider.marginTop}px`,
                marginBottom: `${UI.divider.marginBottom}px`,
            }}
            />

            {/* 로그인하기 버튼 */}
            <button
            type="button"
            onClick={onGoLogin}
            className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
            style={{
                width: `${UI.field.width}px`,
                height: `${UI.field.height}px`,
                borderRadius: `${UI.field.radius}px`,
                background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
                color: '#FFFFFF',
                fontFamily: 'Poppins, sans-serif',
                fontWeight: 500,
                fontSize: '24.46px',
                border: 'none',
                cursor:'pointer',
            }}
            >
            로그인하러 가기
            </button>
        </div>

        <style>{`
            input::placeholder {
            color: ${UI.input.placeholder};
            font-family: ${UI.input.font.family};
            font-weight: ${UI.input.font.weight};
            font-size: ${UI.input.font.size};
            opacity: 0.65;
            }
        `}</style>
        </div>
    )
}
