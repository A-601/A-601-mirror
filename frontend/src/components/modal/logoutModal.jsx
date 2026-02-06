export default function logoutModal({ isOpen, onClose, onConfirm }) {
  if (!isOpen) return null;

  const buttonStyle = `
    w-[140px] h-[44px]
    border-2 border-[#ff0000]
    text-[#fff0f0] text-[18px] font-black tracking-wide
    bg-[linear-gradient(to_bottom,#550000,#220000)]
    shadow-[inset_0_0_10px_rgba(0,0,0,0.8),0_0_20px_rgba(255,0,0,0.4)]
    transition-all
    hover:bg-[linear-gradient(to_bottom,#770000,#330000)]
    hover:shadow-[0_0_30px_rgba(255,0,0,0.6)]
    hover:scale-105
    active:translate-y-[2px]
    active:scale-95
  `;

  return (
    <div
      className="
        fixed inset-0 z-50
        flex items-center justify-center
        bg-black/80
      "
    >
      <div
        className="
          relative
          bg-[#1a1010]
          border-[3px] border-[#331111]
          shadow-[inset_0_0_40px_rgba(0,0,0,0.85),0_0_30px_rgba(255,0,0,0.25)]
          flex flex-col items-center
          pt-[40px] pb-[25px]
        "
        style={{
          width: "380px",
          height: "200px",
          borderImage: 'linear-gradient(to bottom right, #662222, #220505, #662222) 1',
        }}
      >
        {/* scanline 효과 */}
        <div
          className="
            pointer-events-none
            absolute inset-0
            opacity-30
          "
          style={{
            background:
              "repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0,0,0,0.3) 3px, rgba(0,0,0,0.4) 4px)",
          }}
        />

        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          className="
            absolute top-2 right-4
            font-['Orbitron']
            text-[#ff0000]/60 text-[28px]
            cursor-pointer
            transition-all
            hover:text-[#ff0000]
            hover:drop-shadow-[0_0_12px_rgba(255,0,0,0.9)]
            active:scale-90
          "
          aria-label="close"
        >
          ×
        </button>

        {/* 메시지 */}
        <div className="flex flex-col items-center justify-center flex-1 z-10">
          <p
            className="
              text-[#fff0f0]
              text-[22px]
              font-black
              tracking-widest
              font-['Orbitron']
              drop-shadow-[0_0_12px_rgba(255,0,0,0.6)]
            "
          >
            로그아웃하시겠습니까?
          </p>
        </div>

        {/* 확인 버튼 */}
        <div className="z-10 translate-y-[-10px]">
          <button onClick={onConfirm} className={buttonStyle}>
            네
          </button>
        </div>
      </div>
    </div>
  );
}
