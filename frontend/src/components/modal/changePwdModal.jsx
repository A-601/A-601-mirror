// src/components/modal/changePwdModal.jsx
import { useMemo, useState } from "react";

export default function ChangePasswordModal({ isOpen, onClose, onSubmit }) {
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const isMatch = useMemo(() => {
    if (!passwordConfirm) return true;
    return password === passwordConfirm;
  }, [password, passwordConfirm]);

  const resetForm = () => {
    setPassword("");
    setPasswordConfirm("");
    setErrorMsg("");
  };

  const handleClose = () => {
    resetForm();
    onClose?.();
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!password || !passwordConfirm) {
      setErrorMsg("비밀번호를 입력해 주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      setErrorMsg("비밀번호가 일치하지 않습니다.");
      return;
    }

    setErrorMsg("");
    onSubmit?.({ password });
    handleClose();
  };

  if (!isOpen) return null;

  /* =========================
   * demo.html 테마 + ✅ 각진 UI(rounded 제거)
   * 기능/로직은 그대로
   * ========================= */

  const panelStyle = `
    relative
    bg-[#1a1010]
    rounded-none
    overflow-hidden
    border-[4px] border-[#331111]
    shadow-[inset_0_0_50px_rgba(0,0,0,0.80),_0_0_30px_rgba(255,0,0,0.18)]
    p-[40px]
    flex flex-col items-center justify-center
  `;

  const buttonStyle = `
    relative overflow-hidden
    w-[200px] h-[55px]
    rounded-none
    border-2 border-[#ff0000]
    bg-transparent
    text-[#ff0000] text-[26px] font-bold
    shadow-[0_0_15px_rgba(255,0,0,0.20)]
    transition-all duration-300
    hover:bg-[rgba(255,0,0,0.20)]
    hover:shadow-[0_0_20px_rgba(255,0,0,0.55)]
    active:scale-95
    before:content-['']
    before:absolute before:top-0 before:left-[-120%]
    before:w-full before:h-full
    before:bg-[linear-gradient(90deg,transparent,rgba(255,0,0,0.45),transparent)]
    before:transition-all before:duration-500
    hover:before:left-[120%]
  `;

  const labelStyle = `
    w-[200px]
    text-[#fff0f0] text-[26px]
    font-['Orbitron',sans-serif]
    tracking-wide
    drop-shadow-[0_0_8px_rgba(255,255,255,0.18)]
    text-left
  `;

  const inputBgStyle = `
    bg-[rgba(20,0,0,0.60)]
    border border-[rgba(255,0,0,0.20)]
    shadow-[inset_0_0_30px_rgba(255,0,0,0.20)]
    focus:border-[rgba(255,0,0,0.70)]
    focus:shadow-[inset_0_0_30px_rgba(255,0,0,0.28),_0_0_18px_rgba(255,0,0,0.18)]
    outline-none
    rounded-none
  `;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      {/* Modal Box */}
      <div className={panelStyle} style={{ width: "700px", height: "500px" }}>
        {/* 배경 라디얼 + 스캔라인(테마) */}
        <div
          className="
            pointer-events-none
            absolute inset-0
            bg-[radial-gradient(circle_at_center,rgba(100,0,0,0.20)_0%,rgba(10,5,5,1)_80%)]
            opacity-80
          "
        />
        <div
          className="
            pointer-events-none
            absolute inset-0
            opacity-30
            bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_2px,rgba(0,0,0,0.30)_3px,rgba(0,0,0,0.40)_4px)]
          "
        />

        {/* 볼트 데코 */}
        <div
          className="
            pointer-events-none
            absolute top-[10px] left-[10px]
            w-[15px] h-[15px]
            rounded-none
            bg-[#220505] border-2 border-[#552222]
            shadow-[inset_2px_2px_5px_rgba(0,0,0,0.80)]
          "
        />
        <div
          className="
            pointer-events-none
            absolute top-[10px] right-[10px]
            w-[15px] h-[15px]
            rounded-none
            bg-[#220505] border-2 border-[#552222]
            shadow-[inset_2px_2px_5px_rgba(0,0,0,0.80)]
          "
        />

        {/* 닫기(X) 버튼 */}
        <button
          onClick={handleClose}
          className="
            absolute top-2 right-8
            text-white/40 text-[50px]
            cursor-pointer
            hover:text-[#ff0000]
            transition-all duration-200
            active:scale-90
          "
          aria-label="close"
        >
          ×
        </button>

        <form
          onSubmit={handleSubmit}
          className="relative z-[1] flex flex-col gap-[30px] items-center w-full"
        >
          {/* 비밀번호 */}
          <div className="flex items-center justify-center w-full gap-[20px] !mt-8">
            <label className={labelStyle}>비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMsg("");
              }}
              className={`w-[380px] h-[55px] px-[15px] text-[#fff0f0] text-[26px] font-['Share_Tech_Mono',monospace]
                ${inputBgStyle} border-2`}
              required
            />
          </div>

          {/* 비밀번호 확인 */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <label className={labelStyle}>비밀번호 확인</label>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => {
                setPasswordConfirm(e.target.value);
                setErrorMsg("");
              }}
              className={`w-[380px] h-[55px] px-[15px] text-[#fff0f0] text-[26px] font-['Share_Tech_Mono',monospace]
                ${inputBgStyle} border-2
                ${!isMatch ? "border-[#ff0000]" : ""}`}
              required
            />
          </div>

          {/* 에러 메시지 */}
          <div className="w-full flex justify-center -mt-[10px]">
            <p
              className={`w-[600px] text-left text-[18px] font-bold transition-all ${
                errorMsg || !isMatch
                  ? "text-[#ff4d4d] opacity-100"
                  : "opacity-0"
              }`}
            >
              {errorMsg || (!isMatch ? "비밀번호가 일치하지 않습니다." : " ")}
            </p>
          </div>

          {/* 변경 버튼 */}
          <div className="!mt-[10px]">
            <button type="submit" className={buttonStyle}>
              변경하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
