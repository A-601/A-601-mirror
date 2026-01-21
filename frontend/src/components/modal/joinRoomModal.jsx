// src/components/modal/joinRoomModal.jsx
import { CloseOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";

export default function JoinRoomModal({ isOpen, onClose, onSubmit, roomTitle }) {
  const [pin, setPin] = useState("");

  useEffect(() => {
    if (!isOpen) return
    setPin("")
  }, [isOpen])

  if (!isOpen) return null;

  const handleJoin = (e) => {
    e.preventDefault();
    onSubmit?.({ pin: String(pin ?? '').trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="relative w-[551px] h-[416px] bg-[#0c0713e6] rounded-[28px] border border-solid border-[#ff0000] shadow-[0px_4px_34.5px_10px_#53070e8f] flex flex-col items-center p-[40px]">
        <button
          onClick={onClose}
          className="absolute top-3 right-7 text-white/40 text-[28px] hover:text-white transition-colors"
        >
          <CloseOutlined />
        </button>

        <form onSubmit={handleJoin} className="w-full flex flex-col !gap-[40px] !mt-[80px]">
          <div className="w-[440px] h-[65px] bg-[#1a0b0b] border border-[#ff0000]/40 rounded-[12px] flex items-center !px-[20px] !mx-auto">
            <span className="text-white text-[22px] font-medium opacity-90">
              {String(roomTitle ?? '')}
            </span>
          </div>

          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN"
            className="w-[440px] h-[65px] bg-[#1a0b0b] border border-[#ff0000]/40 rounded-[12px] text-white text-[22px] !px-[20px] outline-none focus:border-[#ff0000] focus:shadow-[0_0_10px_rgba(255,0,0,0.2)] placeholder:text-white/30 !mx-auto"
          />

          <div className="flex justify-center !mt-[20px]">
            <button
              type="submit"
              className="
                w-[200px] h-[60px] rounded-[15px]
                border-2 border-[#ff1c1c]
                text-white text-[25px] font-bold
                bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_10%,rgba(12,7,19,1)_100%)]
                shadow-[0_0_20px_rgba(255,0,0,0.4)]
                transition-all duration-200
                hover:scale-[1.02] hover:brightness-110
                active:scale-[0.98]
              "
            >
              승선하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
