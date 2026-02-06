import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { findpwdManager } from '../../hooks/user/findpwdManager'

const UI = {
    title: {
        text: '비밀번호 변경',
        style: {
            color: '#FFFFFF',
            fontFamily: 'Poppins, sans-serif',
            fontWeight: 700,
            lineHeight: '1.1',
            letterSpacing: '-0.02em',
        },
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
        maxWidth: 460,
        marginTop: 18,
        marginBottom: 18,
    },

    error: {
        color: '#FFB4B4',
        fontSize: '14px',
        marginTop: '4px', // 필드 바로 밑에 붙도록 조정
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

    // 상세 에러 메시지 상태 관리
    const [userIdError, setUserIdError] = useState('')
    const [emailError, setEmailError] = useState('')
    const [globalError, setGlobalError] = useState('')
    const [emailMessage, setEmailMessage] = useState('')

    const [isVerified, setIsVerified] = useState(false)
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [resetToken, setResetToken] = useState('')

    // 뷰포트 기반 스케일 계산
    const [scale, setScale] = useState(1)
    const baseWidth = 600
    const baseHeight = 900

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
    // 이메일 입력 시 실시간 검증 핸들러
    const handleEmailChange = (e) => {
        const value = e.target.value;
        setEmail(value);
        setEmailMessage(''); // 성공 메시지 초기화
        
        if (value.trim() === '') {
            setEmailError('');
        } else if (!isValidEmail(value)) {
            setEmailError('이메일 형식이 올바르지 않습니다.');
        } else {
            setEmailError(''); // 올바른 형식이면 에러 제거
        }
    }

    const handleUserIdChange = (e) => {
        setUserId(e.target.value);
        if (e.target.value.trim() !== '') {
            setUserIdError('');
        }
    }

    const bigBoxStyle = {
        width: '100%',
        height: `${UI.field.height}px`,
        borderRadius: `${UI.field.radius}px`,
    }

    const duoInputStyle = {
        flex: 1,
        minWidth: 0,
        height: `${UI.duo.inputH}px`,
        borderRadius: `${UI.duo.radius}px`,
    }

    const duoButtonStyle = {
        flexShrink: 0,
        width: '30%',
        minWidth: '100px',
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
        // 모든 메시지 초기화
        setUserIdError('')
        setEmailError('')
        setGlobalError('')
        setEmailMessage('')
        setIsVerified(false)

        const trimmedId = userId.trim()
        const trimmedEmail = email.trim()

        if (!trimmedId) return setUserIdError('아이디를 입력해주세요.')
        if (!trimmedEmail) return setEmailError('이메일을 입력해주세요.')
        if (!isValidEmail(trimmedEmail)) return setEmailError('이메일 형식이 올바르지 않습니다.')

        try {
            setSendCodeLoading(true)
            // 백엔드 요구사항에 맞춰 ID와 이메일을 함께 보냄
            await findpwdManager.sendResetCode({
                login_id: trimmedId,
                email: trimmedEmail,
            })
            setEmailMessage('인증 코드가 전송되었습니다.')
        } catch (err) {
            const msg = err?.message || ''
            // 백엔드 에러 메시지에 따른 필드별 에러 분기
            if (msg.includes('아이디') || msg.includes('login') || msg.includes('존재하지 않')) {
                setUserIdError('유효한 아이디가 아닙니다.')
            } else if (msg.includes('이메일') || msg.includes('email')) {
                setEmailError('유효한 이메일이 아닙니다.')
            } else {
                setGlobalError(msg || '인증 코드 전송에 실패했습니다.')
            }
        } finally {
            setSendCodeLoading(false)
        }
    }

    const onVerifyCode = async () => {
        setGlobalError('')
        const trimmedCode = code.trim()
        if (!trimmedCode) return setGlobalError('인증 코드를 입력해주세요.')

        try {
            setVerifyLoading(true)
            const token = await findpwdManager.verifyResetCode({
                login_id: userId.trim(),
                email: email.trim(),
                code: trimmedCode,
            })
            setResetToken(token)
            setIsVerified(true)
            setGlobalError('인증번호가 확인되었습니다.')
        } catch (err) {
            setIsVerified(false)
            setGlobalError(err?.message || '인증 코드가 올바르지 않습니다.')
        } finally {
            setVerifyLoading(false)
        }
    }

    const passwordsMatch = newPassword.length > 0 && confirmPassword.length > 0 && newPassword === confirmPassword
    const canSubmit = isVerified && passwordsMatch && !resetLoading

    const onChangePassword = async () => {
        setGlobalError('')
        try {
            setResetLoading(true)
            await findpwdManager.resetPassword({
                reset_token: resetToken,
                new_password: newPassword,
            })
            navigate('/login')
        } catch (err) {
            setGlobalError(err?.message || '비밀번호 변경에 실패했습니다.')
        } finally {
            setResetLoading(false)
        }
    }

    return (
        <div
            className="flex flex-col items-center w-full px-4 overflow-y-auto"
            style={{
                transform: `scale(${scale})`,
                transformOrigin: 'top center',
            }}
        >
            <div className={UI.title.className} style={{ ...UI.title.style, width: '100%', maxWidth: `${UI.field.maxWidth}px`, marginBottom: "50px" }}>
                {UI.title.text}
            </div>

            <div className="flex flex-col w-full gap-4" style={{ maxWidth: `${UI.field.maxWidth}px` }}>
                {/* 아이디 입력 섹션 */}
                <div className="w-full">
                    <input
                        value={userId}
                        onChange={(e) => { setUserId(e.target.value); setUserIdError(''); }}
                        placeholder="아이디"
                        className="block outline-none transition focus:ring-2 focus:ring-white/20"
                        style={{ ...bigBoxStyle, ...inputBaseStyle }}
                    />
                    {userIdError && <div style={{ ...UI.error }}>{userIdError}</div>}
                </div>

                {/* 이메일 입력 섹션 (실시간 트리거 적용) */}
                <div className="w-full">
                    <div style={{ display: 'flex', alignItems: 'center', gap: `${UI.duo.gap}px` }}>
                        <input
                            value={email}
                            onChange={handleEmailChange} // 실시간 검증 트리거
                            placeholder="이메일을 입력해주세요."
                            className="block outline-none transition focus:ring-2 focus:ring-white/20"
                            style={{ ...duoInputStyle, ...inputBaseStyle }}
                        />
                        <button
                            type="button"
                            onClick={onSendCode}
                            // 이메일 형식이 틀리면 버튼 비활성화로 더 직관적인 UX 제공
                            disabled={sendCodeLoading || !userId || !email || !!emailError}
                            className="select-none disabled:opacity-60 active:scale-[0.99] transition"
                            style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor: 'pointer' }}
                        >
                            {sendCodeLoading ? '...' : '코드 전송'}
                        </button>
                    </div>
                    {/* 실시간으로 나타나는 에러 메시지 */}
                    {emailError && <div style={{ ...UI.error }}>{emailError}</div>}
                    {emailMessage && <div style={{ ...UI.error, color: '#90EE90' }}>{emailMessage}</div>}
                </div>

                {/* 인증 코드 섹션 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: `${UI.duo.gap}px` }}>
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
                        disabled={verifyLoading || !code}
                        className="select-none disabled:opacity-60 active:scale-[0.99] transition"
                        style={{ ...duoButtonStyle, ...gradientBoxStyle(UI.smallButton.font), cursor: 'pointer' }}
                    >
                        {verifyLoading ? '...' : isVerified ? '완료' : '확인'}
                    </button>
                </div>

                {/* 전역 에러/성공 메시지 */}
                {globalError && <div style={{ ...UI.error, color: globalError.includes('성공') || globalError.includes('확인되었습니다') ? '#90EE90' : UI.error.color }}>{globalError}</div>}

                {/* 비밀번호 입력 섹션 (인증 완료 시) */}
                {isVerified && (
                    <div className="flex flex-col gap-4 w-full">
                        <input
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="새 비밀번호"
                            className="block outline-none transition focus:ring-2 focus:ring-white/20"
                            style={{ ...bigBoxStyle, ...inputBaseStyle }}
                        />
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="비밀번호 확인"
                            className="block outline-none transition focus:ring-2 focus:ring-white/20"
                            style={{ ...bigBoxStyle, ...inputBaseStyle }}
                        />
                        {newPassword && confirmPassword && !passwordsMatch && (
                            <div style={UI.error}>비밀번호가 서로 일치하지 않습니다.</div>
                        )}
                    </div>
                )}

                <div style={{ ...UI.divider, width: '100%', margin: '18px 0' }} />

                <button
                    type="button"
                    onClick={onChangePassword}
                    disabled={!canSubmit}
                    className="select-none disabled:opacity-60 active:scale-[0.99] transition"
                    style={{ ...bigBoxStyle, ...gradientBoxStyle({ family: 'Poppins', weight: 500, size: '20px' }), cursor: !canSubmit ? 'not-allowed' : 'pointer' }}
                >
                    {resetLoading ? '변경 중...' : '비밀번호 변경하기'}
                </button>

                <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="select-none active:scale-[0.99] transition"
                    style={{ ...bigBoxStyle, ...gradientBoxStyle({ family: 'Poppins', weight: 500, size: '20px' }), cursor: 'pointer' }}
                >
                    로그인으로 돌아가기
                </button>
            </div>

            <style>{`
                input::placeholder {
                    color: ${UI.input.placeholder};
                    font-family: ${UI.input.font.family};
                    opacity: 0.65;
                }
            `}</style>
        </div>
    )
}