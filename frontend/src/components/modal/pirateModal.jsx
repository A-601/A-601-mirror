export default function logoutModal({ isOpen, onClose, onConfirm }) {
    if (!isOpen) return null;

    
    const buttonStyle = `
        w-[160px] h-[48px] rounded-[10px]
        border border-[#ff1c1c]
        text-white text-[22px] font-bold
        bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
        shadow-[0_0_20px_rgba(255,0,0,0.4)]
        transition-all hover:scale-105 hover:brightness-125 active:scale-95
    `;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
            {/* Modal Box: 가로 500px, 세로 280px로 축소 */}
            <div
                className="relative bg-[#0c0713e6] rounded-[20px] border border-[#ff0000]
                           shadow-[0px_0px_30px_rgba(83,7,14,0.6)]
                           p-[30px] flex flex-col items-center justify-center"
                style={{ width: "500px", height: "280px" }}
            >
                {/* 닫기(X) 버튼: 위치와 크기 미세 조정 */}
                <button
                    onClick={onClose}
                    className="
                        absolute top-2 right-6
                        text-white/40 text-[40px]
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

                {/* 중앙 메시지: 텍스트 크기를 36px -> 28px로 조절 */}
                <div className="flex flex-col items-center justify-center flex-1">
                    <p className="text-white text-[28px] font-black tracking-wide">
                        정말 죽이시겠습니까?? 
                    </p>
                </div>

                <div className="!mb-[40px]"> 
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