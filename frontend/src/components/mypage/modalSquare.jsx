// modalSquare.jsx
export default function ModalSquare({ children }) {
  const BASE_W = 850;
  const BASE_H = 580;

  return (
    <div
      style={{
        width: BASE_W,
        height: BASE_H,
      }}
    >
      {/* 실제 ModalSquare */}
      <div
        className="
          relative w-full h-full
          overflow-hidden
          p-8 !pt-[40px]
          flex flex-col
          text-[#ff0000]

          /* ✅ round 제거 */
          rounded-none

          /* demo.html 터미널 콘솔 톤 */
          bg-[#1a1010]
          border-[4px] border-[#331111]
          shadow-[inset_0_0_50px_rgba(0,0,0,0.80),_0_0_30px_rgba(255,0,0,0.15)]
        "
      >
        {/* 좌/우 상단 “볼트” 데코 */}
        <div
          className="
            pointer-events-none
            absolute top-[10px] left-[10px]
            w-[15px] h-[15px]
            /* ✅ 원형 제거 */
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
            /* ✅ 원형 제거 */
            rounded-none
            bg-[#220505] border-2 border-[#552222]
            shadow-[inset_2px_2px_5px_rgba(0,0,0,0.80)]
          "
        />

        {/* 은은한 배경 라디얼 + 스캔라인 */}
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

        {/* 컨텐츠 */}
        <div className="relative z-[1] w-full h-full">{children}</div>
      </div>
    </div>
  );
}
