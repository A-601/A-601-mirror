// src/components/Login/FindPasswordForm.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { findpwdManager } from '../../hooks/user/findpwdManager'


const UI = {
    title: {
        text: '비밀번호 변경',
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

    error: {
        color: '#FFB4B4',
        fontSize: '14px',
        marginBottom: 12,
    },
    }

    export default function FindPasswordForm() {
    const navigate = useNavigate()

    const [userId, setUserId] = useState('')
    const [email, setEmail] = useState('')
    const [code, setCode] = useState('')

    const [sendCodeLoading, setSendCodeLoading] = useState(false)
    const [verifyLoading, setVerifyLoading] = useState(false)
    const [resetLoading, setResetLoading] = useState(false)

    const [error, setError] = useState('')

    // 인증 성공 여부 (성공해야 비밀번호 입력칸 표시)
    const [isVerified, setIsVerified] = useState(false)

    // 새 비밀번호
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')

    const [resetToken, setResetToken] = useState('')

    const isValidEmail = (value) => {
        const v = (value ?? '').trim()
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    }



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

    const gradientBoxStyle = (font) => ({
        background: `linear-gradient(90deg, ${UI.gradient.left}, ${UI.gradient.right})`,
        color: '#FFFFFF',
        fontFamily: font.family,
        fontWeight: font.weight,
        fontSize: font.size,
        border: 'none',
    })

    const onSendCode = async () => {
        setError('')
        setIsVerified(false)
        setResetToken('')
        setNewPassword('')
        setConfirmPassword('')

        const trimmedId = userId.trim()
        const trimmedEmail = email.trim()

        if (!trimmedId) return setError('아이디를 입력해주세요.')
        if (!trimmedEmail) return setError('이메일을 입력해주세요.')
        if (!isValidEmail(trimmedEmail)) return setError('이메일 형식이 올바르지 않습니다.')

        try {
            setSendCodeLoading(true)
            await findpwdManager.sendResetCode({
                login_id: trimmedId,
                email: trimmedEmail,
            })
            setCode('')
            setError('인증 코드가 전송되었습니다.')
        } catch(err) {
            setError(err?.message || '인증 코드를 전송하지 못했습니다.')
        } finally {
            setSendCodeLoading(false)
        }
    }

    const onVerifyCode = async () => {
        setError('')
        setIsVerified(false)
        setResetToken('')
        setNewPassword('')
        setConfirmPassword('')

        const trimmedId = userId.trim()
        const trimmedEmail = email.trim()
        const trimmedCode = code.trim()

        if (!trimmedId) return setError('아이디를 입력해주세요.')
        if (!trimmedEmail) return setError('이메일을 입력해주세요.')
        if (!isValidEmail(trimmedEmail)) return setError('이메일 형식이 올바르지 않습니다.')
        if (!trimmedCode) return setError('인증 코드를 입력해주세요.')

        try {
        setVerifyLoading(true)
        const token = await findpwdManager.verifyResetCode({
            login_id: trimmedId,
            email: trimmedEmail,
            code: trimmedCode,
        })

        setResetToken(token)
        setIsVerified(true)
        setError('인증번호가 확인되었습니다.')
        } catch(err) {
            setIsVerified(false)
            setResetToken('')
            setError(err?.message || '인증 코드가 올바르지 않습니다.')
        } finally {
            setVerifyLoading(false)
        }
    }

    const passwordsMatch =
        newPassword.length > 0 &&
        confirmPassword.length > 0 &&
        newPassword === confirmPassword

    const showPasswordMismatchWarning =
        isVerified &&
        newPassword.length > 0 &&
        confirmPassword.length > 0 &&
        newPassword !== confirmPassword

    const canSubmit = isVerified && passwordsMatch && !resetLoading


    const onChangePassword = async () => {
        setError('')

        if (!isVerified) return setError('이메일 인증을 완료해주세요.')
        if (!resetToken) return setError('인증 토큰이 없습니다. 인증을 다시 진행해주세요.')
        if (!passwordsMatch) return setError('비밀번호가 서로 일치하지 않습니다.')

        try {
            setResetLoading(true)
            await findpwdManager.resetPassword({
                reset_token: resetToken,
                new_password: newPassword,
            })
            setError('비밀번호가 성공적으로 변경되었습니다.')
            navigate('/login')
        } catch (err){
            setError(err?.message || '비밀번호 변경에 실패했습니다.')
        } finally {
            setResetLoading(false)
        }
    }

    return (
        <div className="flex flex-col items-center">
        {/* Title */}
        <div className={UI.title.className} style={{ ...UI.title.style, width: `${UI.field.width}px` }}>
            {UI.title.text}
        </div>

        {/* Error */}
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

        <div className="grid gap-4 justify-items-center">
            {/* 아이디 입력 */}
            <input
            value={userId}
            onChange={(e) => {
                setUserId(e.target.value)
                setIsVerified(false)
                setResetToken('')
                setNewPassword('')
                setConfirmPassword('')
            }}
            placeholder="아이디"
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
                setNewPassword('')
                setConfirmPassword('')
                }}
                placeholder="이메일을 입력해주세요."
                autoComplete="email"
                className="block outline-none transition focus:ring-2 focus:ring-white/20"
                style={{ ...duoInputStyle, ...inputBaseStyle }}
            />

            <button
                type="button"
                onClick={onSendCode}
                disabled={sendCodeLoading || !userId || !email}
                className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
                style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor: 'pointer', }}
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
                onChange={(e) => {
                setCode(e.target.value)
                setIsVerified(false)
                setResetToken('')
                setNewPassword('')
                setConfirmPassword('')
                }}
                placeholder="인증 코드"
                className="block outline-none transition focus:ring-2 focus:ring-white/20"
                style={{ ...duoInputStyle, ...inputBaseStyle }}
            />

            <button
                type="button"
                onClick={onVerifyCode}
                disabled={verifyLoading || !userId || !email || !code}
                className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
                style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor:'pointer', }}
            >
                {verifyLoading ? '확인 중...' : isVerified ? '확인 완료' : '확인'}
            </button>
            </div>

            {/* 인증 완료 후에만 노출 */}
            {isVerified && (
            <>
                {/* 비밀번호 입력 */}
                <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="비밀번호"
                autoComplete="new-password"
                className="block outline-none transition focus:ring-2 focus:ring-white/20"
                style={{ ...bigBoxStyle, ...inputBaseStyle }}
                />

                {/* 비밀번호 확인 입력 */}
                <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="비밀번호 확인"
                autoComplete="new-password"
                className="block outline-none transition focus:ring-2 focus:ring-white/20"
                style={{ ...bigBoxStyle, ...inputBaseStyle }}
                />

                {/* 불일치 경고 */}
                {showPasswordMismatchWarning && (
                    <div
                        style={{
                        width: `${UI.field.width}px`,
                        color: UI.error.color,
                        fontSize: UI.error.fontSize,
                        fontFamily: 'Poppins, sans-serif',
                        marginTop: 6,
                        }}
                    >
                        비밀번호가 서로 일치하지 않습니다.
                    </div>
                )}
            </>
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

            {/* 비밀번호 변경하기 버튼 */}
            <button
            type="button"
            onClick={onChangePassword}
            disabled={!canSubmit}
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
                cursor: !canSubmit ? 'not-allowed' : 'pointer',
            }}
            >
            {resetLoading ? '변경 중...' : '비밀번호 변경하기'}
            </button>
        </div>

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
