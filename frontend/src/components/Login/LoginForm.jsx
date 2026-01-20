// src/components/Login/LoginForm.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLoginManager } from '../../hooks/user/loginManager'
import { GoogleLogin } from '@react-oauth/google'
import { useRef } from 'react'


const UI = {
    title: {
        text: '승선 절차',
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

    divider: {
        color: '#727272',
        width: 460,
        marginTop: 18,
        marginBottom: 18,
    },

    subButtons: {
        width: 225.61,
        height: 45.12,
        radius: 18.8,
        gap: 8,
        gradientLeft: '#501794',
        gradientRight: '#3E70A1',
        textColor: '#FFFFFF',
        font: {
        family: 'Poppins, sans-serif',
        weight: 500,
        size: '17.04px',
        },
    },

    helperText: {
        font: {
        family: 'Poppins, sans-serif',
        weight: 500,
        size: '14.53px',
        },
        leftColor: 'rgba(255,255,255,0.75)',
        linkColor: '#9D5CE9',
        marginTop: 10,
    },
    }

    export default function LoginForm() {
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const { login, googleLogin, isLoading } = useLoginManager() 
    const [error, setError] = useState('') 
    const googleButtonRef=useRef(null)

    const commonBoxStyle = {
        width: `${UI.field.width}px`,
        height: `${UI.field.height}px`,
        borderRadius: `${UI.field.radius}px`,
    }

    const onSubmit = async (e) => {
        e.preventDefault()
        setError('')

        try {
            await login({
            loginId: username,
            password: password,
            })
            
        } catch (err) {
            setError(err.message || '아이디 또는 비밀번호가 올바르지 않습니다.')
        }
    }

    const handleGoogleSuccess = async (credentialResponse) => {
    try {
      setError('')
      console.log('🔍 Google credential:', credentialResponse.credential)
      await googleLogin(credentialResponse.credential) // 
    } catch (err) {
      setError(err.message || '구글 로그인에 실패했습니다.')
        }
    }
    const handleCustomButtonClick = () => {
    
    googleButtonRef.current?.querySelector('div[role="button"]')?.click()
  }

    const handleGoogleError = () => {
        setError('구글 로그인이 취소되었습니다.')
    }
   

    const onSignup = () => {
        navigate('/signup')
    }

    const onFindID = () => {
        navigate('/findid')
    }

    const onFindPWD = () => {
        navigate('/findpwd')
    }

    

    return (
        <div className="flex flex-col items-center">
        {/* Title */}
        <div className={UI.title.className} style={{
                ...UI.title.style,
                width: `${UI.field.width}px`,
            }}>
            {UI.title.text}
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="grid gap-4 justify-items-center">
            {error && (
                <div
                style={{
                    width: `${UI.field.width}px`,
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 59, 48, 0.1)',
                    border: '1px solid rgba(255, 59, 48, 0.3)',
                    color: '#FF3B30',
                    fontSize: '14px',
                    textAlign: 'center',
                }}
                >
                {error}
                </div>
            )}
            {/* 아이디 입력 */}
            <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="아이디"
            autoComplete="username"
            disabled={isLoading}
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{
                ...commonBoxStyle,
                backgroundColor: UI.input.bg,
                color: UI.input.text,
                border: `1px solid ${UI.input.border}`,
                fontFamily: UI.input.font.family,
                fontWeight: UI.input.font.weight,
                fontSize: UI.input.font.size,
                paddingLeft: '20px',
                paddingRight: '20px',
            }}
            />

            {/* 비밀번호 입력 */}
            <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            autoComplete="current-password"
            disabled={isLoading}
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{
                ...commonBoxStyle,
                backgroundColor: UI.input.bg,
                color: UI.input.text,
                border: `1px solid ${UI.input.border}`,
                fontFamily: UI.input.font.family,
                fontWeight: UI.input.font.weight,
                fontSize: UI.input.font.size,
                paddingLeft: '20px',
                paddingRight: '20px',
            }}
            />

            {/* 로그인 버튼 */}
            <button
            type="submit"
            disabled={!username || !password || isLoading}
            className={[
                UI.button.className,
                'block select-none',
                'disabled:opacity-60 disabled:cursor-not-allowed',
                'active:scale-[0.99]',
                'transition',
            ].join(' ')}
            style={{
                ...commonBoxStyle,
                background: `linear-gradient(90deg, ${UI.button.gradientLeft}, ${UI.button.gradientRight})`,
                color: UI.button.textColor,
                fontFamily: UI.button.font.family,
                fontWeight: UI.button.font.weight,
                fontSize: UI.button.font.size,
                cursor: !username || !password || isLoading ? 'not-allowed' : 'pointer',
            }}
            >
            {isLoading ? '로그인 중...' : '로그인'}
            </button>

            {/* 로그인 버튼 아래 가로선 */}
            <div
            style={{
                width: `${UI.divider.width}px`,
                height: '1.5px',
                backgroundColor: UI.divider.color,
                marginTop: `${UI.divider.marginTop}px`,
                marginBottom: `${UI.divider.marginBottom}px`,
            }}
            />

            {/* Google / 회원가입 버튼 */}
            <div
            className="grid"
            style={{
                gridTemplateColumns: `${UI.subButtons.width}px ${UI.subButtons.width}px`,
                gap: `${UI.subButtons.gap}px`,
                width: `${UI.field.width}px`,
                justifyContent: 'space-between',
            }}
            >
            {/* 숨겨진 GoogleLogin */}
            <div ref={googleButtonRef} style={{ display: 'none' }}>
                <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap={false}
                />
            </div>

            {/* 커스텀 Google 버튼 */}
            <button
                type="button"
                onClick={handleCustomButtonClick}
                disabled={isLoading}
                className="select-none transition active:scale-[0.99]"
                style={{
                width: `${UI.subButtons.width}px`,
                height: `${UI.subButtons.height}px`,
                borderRadius: `${UI.subButtons.radius}px`,
                background: `linear-gradient(90deg, ${UI.subButtons.gradientLeft}, ${UI.subButtons.gradientRight})`,
                color: UI.subButtons.textColor,
                fontFamily: UI.subButtons.font.family,
                fontWeight: UI.subButtons.font.weight,
                fontSize: UI.subButtons.font.size,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
                }}
            >
                Google
            </button>

            <button
                type="button"
                onClick={onSignup}
                disabled={isLoading}
                className="select-none transition active:scale-[0.99]"
                style={{
                width: `${UI.subButtons.width}px`,
                height: `${UI.subButtons.height}px`,
                borderRadius: `${UI.subButtons.radius}px`,
                background: `linear-gradient(90deg, ${UI.subButtons.gradientLeft}, ${UI.subButtons.gradientRight})`,
                border: `1px solid ${UI.subButtons.border}`,
                color: UI.subButtons.textColor,
                fontFamily: UI.subButtons.font.family,
                fontWeight: UI.subButtons.font.weight,
                fontSize: UI.subButtons.font.size,
                cursor: isLoading ? 'not-allowed' : 'pointer', 
    opacity:    isLoading ? 0.6 : 1, 
                }}
            >
                회원가입
            </button>
            </div>

            {/* Helper text */}
            <div
            style={{
                width: `${UI.field.width}px`,
                marginTop: `${UI.helperText.marginTop+35}px`,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'left',
                gap: '6px',
            }}
            >
            <span style={{ color: UI.helperText.leftColor }}>
                아이디를 잊어버리셨나요?
            </span>

            <button
                type="button"
                onClick={onFindID}
                className="underline-offset-2 hover:underline transition"
                style={{
                color: UI.helperText.linkColor,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                }}
            >
                여기서 재설정하세요!
            </button>
            </div>

            <div
            style={{
                width: `${UI.field.width}px`,
                marginTop: `${UI.helperText.marginTop-10}px`,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'left',
                gap: '6px',
            }}
            >
            <span style={{ color: UI.helperText.leftColor }}>
                비밀번호를 잊어버리셨나요?
            </span>

            <button
                type="button"
                onClick={onFindPWD}
                className="underline-offset-2 hover:underline transition"
                style={{
                color: UI.helperText.linkColor,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                }}
            >
                여기서 재설정하세요!
            </button>
            </div>

            <div
            style={{
                width: `${UI.field.width}px`,
                marginTop: `${UI.helperText.marginTop-10}px`,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'left',
                gap: '6px',
            }}
            >
            <span style={{ color: UI.helperText.leftColor }}>
                사용하는 개인정보가 궁금하신가요?
            </span>

            <button
                type="button"
                // onClick={}
                className="underline-offset-2 hover:underline transition"
                style={{
                color: UI.helperText.linkColor,
                fontFamily: UI.helperText.font.family,
                fontWeight: UI.helperText.font.weight,
                fontSize: UI.helperText.font.size,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                }}
            >
                여기서 확인하세요!
            </button>
            </div>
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
