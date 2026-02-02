export default function logoutModal({ isOpen, onClose, onConfirm }) {
    if (!isOpen) return null;

    
    const buttonStyle = `
        w-[120px] h-[40px] rounded-[10px]
        border border-[#ff1c1c]
        text-white text-[18px] font-bold
        bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
        shadow-[0_0_20px_rgba(255,0,0,0.4)]
        transition-all hover:scale-105 hover:brightness-125 active:scale-95
    `;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            <div
                className="relative bg-[#0c0713e6] rounded-[16px] border border-[#ff0000]
                           shadow-[0px_0px_30px_rgba(83,7,14,0.6)]
                           p-[24px] flex flex-col items-center justify-center"
                style={{ width: "380px", height: "200px" }}
            >
                <button
                    onClick={onClose}
                    className="
                        absolute top-1 right-4
                        text-white/40 text-[32px]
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

                <div className="flex flex-col items-center justify-center flex-1">
                    <p className="text-white text-[22px] font-black tracking-wide">
                        로그아웃하시겠습니까?
                    </p>
                </div>

                <div className="!mb-[24px]">
                    <button
                        onClick={onConfirm}
                        className={buttonStyle}
                    >
                        네
                    </button>
                </div>
            </div>
        </div>
    );
}