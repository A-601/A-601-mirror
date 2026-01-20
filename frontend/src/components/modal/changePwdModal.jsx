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

    /* ===== MypageForm에서 가져온 스타일 ===== */
    const buttonStyle = `
        w-[200px] h-[55px] rounded-[10px]
        border border-[#ff1c1c]
        text-white text-[28px] font-bold
        bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
        shadow-[0_0_25px_rgba(255,0,0,0.5)]
        transition-all hover:scale-105 hover:brightness-125 active:scale-95
    `;

    const labelStyle = "w-[200px] text-white text-[28px] font-bold text-left";

    const inputBgStyle =
        "bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.18)_0%,rgba(19,7,29,1)_50%,rgba(12,7,19,1)_100%)] border-[#ff0000]/25 focus:border-[#ff0000]/70 outline-none";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
        {/* Modal Box */}
        <div
            className="relative bg-[#0c0713e6] rounded-[24px] border border-[#ff0000]
                    shadow-[0px_0px_40px_rgba(83,7,14,0.6)]
                    p-[40px] flex flex-col items-center justify-center"
            style={{ width: "700px", height: "500px" }}
        >
            {/* 닫기(X) 버튼 */}
            <button 
                onClick={onClose}
                className="absolute top-1 right-8 text-white/40 text-[50px] cursor-pointer hover:text-[#ff0000] transition-all duration-200 active:scale-90"
            >
                ×
            </button>


            <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-[30px] items-center w-full"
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
                className={`w-[380px] h-[55px] px-[15px] text-white text-[28px]
                    ${inputBgStyle} border-2 rounded-[10px]`}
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
                className={`w-[380px] h-[55px] px-[15px] text-white text-[28px]
                    ${inputBgStyle} border-2 rounded-[10px]
                    ${!isMatch ? "border-[#ff0000]" : ""}`}
                required
                />
            </div>

            {/* 에러 메시지 */}
            <div className="w-full flex justify-center -mt-[10px]">
                <p
                className={`w-[600px] text-left text-[20px] font-bold transition-all ${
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
