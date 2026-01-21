// src/components/modal/ConfirmExitModal.jsx

export default function ConfirmExitModal({ isOpen, onClose, onConfirm }) {
    if (!isOpen) return null;

    const buttonStyle = `
        w-[200px] h-[55px] rounded-[10px]
        border border-[#ff1c1c]
        text-white text-[28px] font-bold
        bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
        shadow-[0_0_25px_rgba(255,0,0,0.5)]
        transition-all hover:scale-105 hover:brightness-125 active:scale-95
    `;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
        {/* Modal Box */}
        <div
            className="relative bg-[#0c0713e6] rounded-[24px] border border-[#ff0000]
                    shadow-[0px_0px_40px_rgba(83,7,14,0.6)]
                    p-[40px] flex flex-col items-center justify-center"
            style={{ width: "700px", height: "400px" }}
        >
            {/* 닫기(X) 버튼 */}
            <button
            onClick={onClose}
            className="
                absolute top-1 right-8
                text-white/40 text-[50px]
                cursor-pointer
                transition-all duration-200
                hover:text-[#ff0000]
                hover:drop-shadow-[0_0_10px_rgba(255,0,0,0.8)]
                active:scale-90
            "
            aria-label="close"
            >
            ×
            </button>

            {/* 중앙 메시지 */}
            <div className="flex flex-col items-center justify-center flex-1">
            <p className="text-white text-[36px] font-black tracking-wide">
                정말 나가시겠습니까?
            </p>
            </div>

            {/* 하단 버튼 */}
            <div className="!mb-[20px]">
            <button
                onClick={onConfirm}
                className={buttonStyle}
            >
                나가기
            </button>
            </div>
        </div>
        </div>
    );
}
