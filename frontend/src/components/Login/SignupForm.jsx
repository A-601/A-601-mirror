// src/components/Login/LoginForm.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const UI = {
    title: {
        text: '회원가입',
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

    button: {
        gradientLeft: '#501794',
        gradientRight: '#3E70A1',
        textColor: '#FFFFFF',
        font: {
        family: 'Poppins, sans-serif',
        weight: 500,
        size: '24.46px',
        },
        className: 'mt-6',
    },

    smallButton: {
        gradientLeft: '#501794',
        gradientRight: '#3E70A1',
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

    error: {
        color: '#FFB4B4',
        fontSize: '14px',
        marginBottom: 12,
    },
    }

    export default function LoginForm() {
    const navigate = useNavigate()

    const [userId, setUserId] = useState('')
    const [email, setEmail] = useState('')
    const [code, setCode] = useState('')
    const [nickname, setNickname] = useState('')
    const [password, setPassword] = useState('')

    const [sendCodeLoading, setSendCodeLoading] = useState(false)
    const [verifyLoading, setVerifyLoading] = useState(false)
    const [isVerified, setIsVerified] = useState(false)

    const [submitLoading, setSubmitLoading] = useState(false)
    const [error, setError] = useState('')

    const bigBoxStyle = {
        width: `${UI.field.width}px`,
        height: `${UI.field.height}px`,
        borderRadius: `${UI.field.radius}px`,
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

    const gradientButtonStyle = (font) => ({
        background: `linear-gradient(90deg, ${UI.button.gradientLeft}, ${UI.button.gradientRight})`,
        color: UI.button.textColor,
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: font.size,
        border: 'none',
    })

    const onSendCode = async () => {
        setError('')
        if (!email) return setError('이메일을 입력해주세요.')

        try {
        setSendCodeLoading(true)
        // TODO: 실제 코드 전송 API 호출
        await new Promise((r) => setTimeout(r, 600))
        setIsVerified(false)
        } catch {
        setError('인증 코드를 전송하지 못했습니다.')
        } finally {
        setSendCodeLoading(false)
        }
    }

    const onVerifyCode = async () => {
        setError('')
        if (!email) return setError('이메일을 먼저 입력해주세요.')
        if (!code) return setError('인증 코드를 입력해주세요.')

        try {
        setVerifyLoading(true)
        // TODO: 실제 코드 검증 API 호출
        await new Promise((r) => setTimeout(r, 600))
        setIsVerified(true)
        } catch {
        setIsVerified(false)
        setError('인증 코드가 올바르지 않습니다.')
        } finally {
        setVerifyLoading(false)
        }
    }

    const onSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!userId) return setError('아이디를 입력해주세요.')
        if (!email) return setError('이메일을 입력해주세요.')
        if (!isVerified) return setError('이메일 인증을 완료해주세요.')
        if (!nickname) return setError('닉네임을 입력해주세요.')
        if (!password) return setError('비밀번호를 입력해주세요.')

        try {
        setSubmitLoading(true)
        // TODO: 실제 회원가입 API 호출
        await new Promise((r) => setTimeout(r, 700))
        sessionStorage.setItem('access_token', 'dummy-token')
        navigate('/home', { replace: true })
        } catch {
        setError('회원가입에 실패했습니다.')
        } finally {
        setSubmitLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center">
        {/* Title */}
        <div
            className={UI.title.className}
            style={{ ...UI.title.style, width: `${UI.field.width}px` }}
        >
            {UI.title.text}
        </div>

        <form onSubmit={onSubmit} className="grid gap-4 justify-items-center">
            {/* 아이디 입력 */}
            <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="아이디를 입력해주세요."
            autoComplete="username"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
            />

            {/* 이메일 입력 + 코드 전송 버튼 */}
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
                setIsVerified(false)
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
                style={{
                ...duoButtonStyle,
                ...gradientButtonStyle(UI.smallButton.font),
                fontFamily: UI.smallButton.font.family,
                fontWeight: UI.smallButton.font.weight,
                fontSize: UI.smallButton.font.size,
                cursor: 'pointer',
                }}
            >
                {sendCodeLoading ? '전송 중...' : '코드 전송'}
            </button>
            </div>

            {/* 코드 입력 + 확인 버튼 */}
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
                placeholder="인증 코드"
                className="block outline-none transition focus:ring-2 focus:ring-white/20"
                style={{ ...duoInputStyle, ...inputBaseStyle }}
            />

            <button
                type="button"
                onClick={onVerifyCode}
                disabled={verifyLoading || !email || !code}
                className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
                style={{
                ...duoButtonStyle,
                ...gradientButtonStyle(UI.smallButton.font),
                fontFamily: UI.smallButton.font.family,
                fontWeight: UI.smallButton.font.weight,
                fontSize: UI.smallButton.font.size,
                cursor:'pointer',
                }}
            >
                {verifyLoading ? '확인 중...' : isVerified ? '확인 완료' : '확인'}
            </button>
            </div>

            {/* 닉네임 입력 */}
            <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="닉네임을 입력해주세요."
            autoComplete="nickname"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
            />

            {/* 비밀번호 입력 */}
            <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="8글자 이상 & 특수문자 포함"
            autoComplete="new-password"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
            />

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

            {/* 회원가입 버튼 */}
            <button
            type="submit"
            disabled={!userId || !email || !nickname || !password || !isVerified || submitLoading}
            className={[
                UI.button.className,
                'block select-none',
                'disabled:opacity-60 disabled:cursor-not-allowed',
                'active:scale-[0.99]',
                'transition',
            ].join(' ')}
            style={{
                ...bigBoxStyle,
                background: `linear-gradient(90deg, ${UI.button.gradientLeft}, ${UI.button.gradientRight})`,
                color: UI.button.textColor,
                fontFamily: UI.button.font.family,
                fontWeight: UI.button.font.weight,
                fontSize: UI.button.font.size,
                border: 'none',
                cursor: !userId || !email || !nickname || !password || !isVerified || submitLoading ? 'not-allowed' : 'pointer',
            }}
            >
            {submitLoading ? '가입 중...' : '회원가입'}
            </button>
        </form>

        {/* placeholder 스타일 */}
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
