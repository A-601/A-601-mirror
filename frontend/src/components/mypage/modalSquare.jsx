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
                w-full h-full
                bg-black/70
                border border-[#ff0000]
                rounded-[32px]
                shadow-[0_0_30px_rgba(255,0,0,0.6)]
                p-8 !pt-[40px]
                flex flex-col
                "
      >
        {children}
      </div>
    </div>
  );
}
