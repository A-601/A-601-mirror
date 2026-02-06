// src/components/Login/SignupForm.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDuplicateManager } from "../../hooks/user/duplicateManager";
import { signupManager } from "../../hooks/user/signupManager";

const UI = {
  title: {
    text: "회원가입",
    style: {
      color: "#FFFFFF",
      fontFamily: "Poppins, sans-serif",
      fontWeight: 700,
      lineHeight: "1.1",
      letterSpacing: "-0.02em",
    },
    className: "text-left mb-10 text-4xl sm:text-5xl md:text-6xl lg:text-[77.71px]",
  },

  field: {
    maxWidth: 460,
    height: 68.94,
    radius: 18.8,
  },

  duo: {
    inputRatio: 0.7,
    inputH: 68.94,
    buttonH: 62.67,
    gap: 9,
    radius: 18.8,
  },

  input: {
    bg: "#261046",
    text: "#FFFFFF",
    placeholder: "#FFFFFF",
    border: "rgba(255,255,255,0.08)",
    font: {
      family: "Poppins, sans-serif",
      weight: 500,
      size: "18.29px",
    },
  },

  button: {
    gradientLeft: "#501794",
    gradientRight: "#3E70A1",
    textColor: "#FFFFFF",
    font: {
      family: "Poppins, sans-serif",
      weight: 500,
      size: "20px",
    },
    className: "mt-6",
  },

  smallButton: {
    gradientLeft: "#501794",
    gradientRight: "#3E70A1",
    textColor: "#FFFFFF",
    font: {
      family: "Poppins, sans-serif",
      weight: 500,
      size: "16px",
    },
  },

  divider: {
    color: "#727272",
    maxWidth: 460,
    marginTop: 18,
    marginBottom: 18,
  },

  error: {
    color: "#FFFFFF",
    fontSize: "14px",
    marginBottom: 12,
  },
};

export default function SignupForm() {
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [sendCodeLoading, setSendCodeLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(false);

  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState("");

  const [emailFormatError, setEmailFormatError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  // 뷰포트 기반 스케일 계산 (가로/세로 중 작은 비율 적용 + 스크롤)
  const [scale, setScale] = useState(1);
  const baseWidth = 600;
  const baseHeight = 900;

  useEffect(() => {
    const updateScale = () => {
      const scaleX = window.innerWidth / baseWidth;
      const scaleY = window.innerHeight / baseHeight;
      const newScale = Math.min(1, scaleX, scaleY);
      setScale(newScale);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const {
    fieldErrors,
    checking,
    checkUserId,
    checkEmail,
    checkNickname,
    clearFieldError,
  } = useDuplicateManager();

  const isValidEmail = (value) => {
    const v = (value ?? "").trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  };

  const isValidPassword = (value) => {
    const v = value ?? "";
    const hasMinLength = v.length >= 8;
    const hasSpecialChar = /[^A-Za-z0-9]/.test(v);
    return hasMinLength && hasSpecialChar;
  };

  const bigBoxStyle = {
    width: "100%",
    height: `${UI.field.height}px`,
    borderRadius: `${UI.field.radius}px`,
  };

  const duoInputStyle = {
    flex: 1,
    minWidth: 0,
    height: `${UI.duo.inputH}px`,
    borderRadius: `${UI.duo.radius}px`,
  };

  const duoButtonStyle = {
    flexShrink: 0,
    width: "30%",
    minWidth: "100px",
    height: `${UI.duo.buttonH}px`,
    borderRadius: `${UI.duo.radius}px`,
  };

  const inputBaseStyle = {
    backgroundColor: UI.input.bg,
    color: UI.input.text,
    border: `1px solid ${UI.input.border}`,
    fontFamily: UI.input.font.family,
    fontWeight: UI.input.font.weight,
    fontSize: UI.input.font.size,
    paddingLeft: "20px",
    paddingRight: "20px",
  };

  const gradientButtonStyle = (font) => ({
    background: `linear-gradient(90deg, ${UI.button.gradientLeft}, ${UI.button.gradientRight})`,
    color: UI.button.textColor,
    fontFamily: font.family,
    fontWeight: font.weight,
    fontSize: font.size,
    border: "none",
  });

  const hasAnyFieldError = Boolean(
    fieldErrors?.userId ||
    fieldErrors?.email ||
    fieldErrors?.nickname ||
    emailFormatError ||
    passwordError ||
    confirmPasswordError,
  );

  const onSendCode = async () => {
    setError("");
    setSendCodeLoading(true);

    const trimmed = email.trim();
    if (!trimmed) {
      setSendCodeLoading(false);
      return setError("이메일을 입력해주세요.");
    }

    if (!isValidEmail(trimmed)) {
      setEmailFormatError("이메일 형식이 올바르지 않습니다.");
      setSendCodeLoading(false);
      return;
    }

    try {
      const { ok, duplicate } = await checkEmail(trimmed);

      if (ok && duplicate) {
        setSendCodeLoading(false);
        return;
      }

      if (!ok) {
        setSendCodeLoading(false);
        return;
      }
    } catch {
      setSendCodeLoading(false);
      return;
    }

    try {
      await signupManager.sendEmailCode(trimmed);
      setIsVerified(false);
      setCode("");
      setError("인증 코드가 전송되었습니다.");
    } catch (err) {
      setIsVerified(false);
      setError(err?.message || "인증 코드를 전송하지 못했습니다.");
    } finally {
      setSendCodeLoading(false);
    }
  };

  const onVerifyCode = async () => {
    setError("");
    if (!email) return setError("이메일을 먼저 입력해주세요.");
    if (!code) return setError("인증 코드를 입력해주세요.");

    try {
      setVerifyLoading(true);
      await signupManager.verifyEmailCode(email, code);
      setIsVerified(true);
      setError("맞습니다.");
    } catch (err) {
      setIsVerified(false);
      setError(err?.message || "인증코드가 틀립니다.");
    } finally {
      setVerifyLoading(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedUserId = userId.trim();
    const trimmedEmail = email.trim();
    const trimmedNickname = nickname.trim();

    if (!trimmedUserId) return setError("아이디를 입력해주세요.");
    if (!trimmedEmail) return setError("이메일을 입력해주세요.");
    if (!isVerified) return setError("이메일 인증을 완료해주세요.");
    if (!trimmedNickname) return setError("닉네임을 입력해주세요.");
    if (!password) return setError("비밀번호를 입력해주세요.");

    if (hasAnyFieldError) return;

    try {
      setSubmitLoading(true);

      await signupManager.signup({
        login_id: trimmedUserId,
        email: trimmedEmail,
        password,
        nickname: trimmedNickname,
      });

      navigate("/login", { replace: true });
    } catch (err) {
      setError(err?.message || "회원가입에 실패했습니다.");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col items-start w-full px-4 overflow-y-auto"
      style={{
        transform: `scale(${scale})`,
        transformOrigin: 'top center',
      }}
    >
      {/* Title */}
      <div
        className={UI.title.className}
        style={{ ...UI.title.style, width: "100%", maxWidth: `${UI.field.maxWidth}px`,
        marginBottom: "50px" }}
      >
        {UI.title.text}
      </div>

      <form onSubmit={onSubmit} className="grid gap-4 justify-items-center w-full" style={{ maxWidth: `${UI.field.maxWidth}px` }}>
        {/* 아이디 입력 */}
        <div style={{ width: "100%" }}>
          <input
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value);
              clearFieldError("userId");
            }}
            onBlur={() => checkUserId(userId)}
            placeholder="아이디를 입력해주세요."
            autoComplete="username"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
          />

          {fieldErrors?.userId && (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {fieldErrors.userId}
            </div>
          )}

          {checking?.userId && !fieldErrors?.userId && (
            <div
              style={{
                color: "rgba(255,255,255,0.65)",
                fontSize: "13px",
                marginTop: 8,
              }}
            >
              확인 중...
            </div>
          )}
        </div>

        {/* 이메일 입력 + 코드 전송 버튼 */}
        <div style={{ width: "100%" }}>
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: `${UI.duo.gap}px`,
            }}
          >
            <input
              value={email}
              onChange={(e) => {
                const next = e.target.value;
                setEmail(next);
                setIsVerified(false);

                clearFieldError("email");

                if (next.trim() && !isValidEmail(next)) {
                  setEmailFormatError("이메일 형식이 올바르지 않습니다.");
                } else {
                  setEmailFormatError("");
                }
              }}
              onBlur={() => {
                if (email.trim() && !isValidEmail(email)) {
                  setEmailFormatError("이메일 형식이 올바르지 않습니다.");
                }
              }}
              placeholder="이메일을 입력해주세요."
              autoComplete="email"
              className="block outline-none transition focus:ring-2 focus:ring-white/20"
              style={{ ...duoInputStyle, ...inputBaseStyle }}
            />

            <button
              type="button"
              onClick={onSendCode}
              disabled={
                sendCodeLoading ||
                !email ||
                Boolean(emailFormatError) ||
                Boolean(fieldErrors?.email) ||
                checking.email
              }
              className="select-none disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] transition"
              style={{
                ...duoButtonStyle,
                ...gradientButtonStyle(UI.smallButton.font),
                fontFamily: UI.smallButton.font.family,
                fontWeight: UI.smallButton.font.weight,
                fontSize: UI.smallButton.font.size,
                cursor:
                  sendCodeLoading ||
                  !email ||
                  Boolean(emailFormatError) ||
                  Boolean(fieldErrors?.email) ||
                  checking.email
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {sendCodeLoading ? "전송 중..." : "코드 전송"}
            </button>
          </div>

          {/* 이메일 경고: 형식 에러 > 중복/서버 에러 */}
          {emailFormatError ? (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {emailFormatError}
            </div>
          ) : fieldErrors?.email ? (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {fieldErrors.email}
            </div>
          ) : null}

          {/* 중복 확인 중(버튼 클릭 시에만 발생) */}
          {checking?.email && !emailFormatError && !fieldErrors?.email && (
            <div
              style={{
                color: "rgba(255,255,255,0.65)",
                fontSize: "13px",
                marginTop: 8,
              }}
            >
              확인 중...
            </div>
          )}
        </div>

        {/* 코드 입력 + 확인 버튼 */}
        <div
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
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
              cursor:
                verifyLoading || !email || !code ? "not-allowed" : "pointer",
            }}
          >
            {verifyLoading ? "확인 중..." : isVerified ? "확인 완료" : "확인"}
          </button>
        </div>

        {/* (선택) 글로벌 에러 */}
        {error && (
          <div
            style={{
              width: "100%",
              color: UI.error.color,
              fontSize: UI.error.fontSize,
            }}
          >
            {error}
          </div>
        )}

        {/* 닉네임 입력 */}
        <div style={{ width: "100%" }}>
          <input
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              clearFieldError("nickname");
            }}
            onBlur={() => checkNickname(nickname)}
            placeholder="닉네임을 입력해주세요."
            autoComplete="nickname"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
          />

          {fieldErrors?.nickname && (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {fieldErrors.nickname}
            </div>
          )}

          {checking?.nickname && !fieldErrors?.nickname && (
            <div
              style={{
                color: "rgba(255,255,255,0.65)",
                fontSize: "13px",
                marginTop: 8,
              }}
            >
              확인 중...
            </div>
          )}
        </div>

        {/* 비밀번호 입력 */}
        <div style={{ width: "100%" }}>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              const next = e.target.value;
              setPassword(next);

              if (!next) {
                setPasswordError("");
              } else if (!isValidPassword(next)) {
                setPasswordError(
                  "비밀번호는 8자 이상이며 특수문자를 포함해야 합니다.",
                );
              } else {
                setPasswordError("");
              }

              // 비밀번호 확인 필드와 일치 여부 체크
              if (confirmPassword && next !== confirmPassword) {
                setConfirmPasswordError("비밀번호가 일치하지 않습니다.");
              } else {
                setConfirmPasswordError("");
              }
            }}
            placeholder="8글자 이상 & 특수문자 포함"
            autoComplete="new-password"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
          />

          {passwordError && (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {passwordError}
            </div>
          )}
        </div>

        {/* 비밀번호 확인 입력 */}
        <div style={{ width: "100%" }}>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              const next = e.target.value;
              setConfirmPassword(next);

              if (!next) {
                setConfirmPasswordError("");
              } else if (password && next !== password) {
                setConfirmPasswordError("비밀번호가 일치하지 않습니다.");
              } else {
                setConfirmPasswordError("");
              }
            }}
            placeholder="비밀번호 확인"
            autoComplete="new-password"
            className="block outline-none transition focus:ring-2 focus:ring-white/20"
            style={{ ...bigBoxStyle, ...inputBaseStyle }}
          />

          {confirmPasswordError && (
            <div
              style={{
                color: UI.error.color,
                fontSize: UI.error.fontSize,
                marginTop: 8,
              }}
            >
              {confirmPasswordError}
            </div>
          )}
        </div>

        {/* Divider */}
        <div
          style={{
            width: "100%",
            maxWidth: `${UI.divider.maxWidth}px`,
            height: "1.5px",
            backgroundColor: UI.divider.color,
            marginTop: `${UI.divider.marginTop}px`,
            marginBottom: `${UI.divider.marginBottom}px`,
          }}
        />

        {/* 회원가입 버튼 */}
        <button
          type="submit"
          disabled={
            !userId ||
            !email ||
            !nickname ||
            !password ||
            !confirmPassword ||
            !isVerified ||
            submitLoading ||
            hasAnyFieldError
          }
          className={[
            UI.button.className,
            "block select-none",
            "disabled:opacity-60 disabled:cursor-not-allowed",
            "active:scale-[0.99]",
            "transition",
          ].join(" ")}
          style={{
            ...bigBoxStyle,
            background: `linear-gradient(90deg, ${UI.button.gradientLeft}, ${UI.button.gradientRight})`,
            color: UI.button.textColor,
            fontFamily: UI.button.font.family,
            fontWeight: UI.button.font.weight,
            fontSize: UI.button.font.size,
            border: "none",
            cursor:
              !userId ||
              !email ||
              !nickname ||
              !password ||
              !confirmPassword ||
              !isVerified ||
              submitLoading ||
              hasAnyFieldError
                ? "not-allowed"
                : "pointer",
          }}
        >
          {submitLoading ? "가입 중..." : "회원가입"}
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
  );
}
