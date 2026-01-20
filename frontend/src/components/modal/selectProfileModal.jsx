import { useState } from "react";
import { CheckOutlined, CloseOutlined } from '@ant-design/icons'; 

const profileImages = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  src: `/src/assets/${i + 1}.png`,
  name: `Profile ${i + 1}`
}));

export default function SelectProfileModal ({ isOpen, onSelect, onClose }) {
  const [selectedId, setSelectedId] = useState(null);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="relative w-[680px] h-[520px] bg-[#0c0713e6] rounded-[32px] border border-solid border-[#ff0000] shadow-[0px_4px_20px_15px_rgba(83,7,14,0.7)] flex flex-col items-center p-[35px]">
        
        
        <button 
          onClick={onClose}
          className="absolute top-5 right-8 text-white/40 text-[32px] cursor-pointer hover:text-[#ff0000] transition-all duration-200 active:scale-90"
        >
          <CloseOutlined />
        </button>
        
        <div className="mb-8 px-8 py-2 border border-[#ff0000]/50 rounded-full bg-[#1a0b0b]">
          <span className="text-white text-[22px] font-medium tracking-wider">
            원하는 프로필을 골라주세요
          </span>
        </div>

        <div className="grid grid-cols-4 gap-x-10 gap-y-10 mb-12">
          {profileImages.map((img) => (
            <div
              key={img.id}
              onClick={() => setSelectedId(img.id)}
              className={`
                relative cursor-pointer transition-all duration-300 ease-out
                w-[100px] h-[100px] rounded-full border-2 flex items-center justify-center
                ${selectedId === img.id 
                  ? "border-[#ff0000] scale-115 shadow-[0_0_20px_rgba(255,0,0,0.9)]" 
                  : "border-[#ff0000]/20 hover:border-[#ff0000]/60 scale-100"}
              `}
            >
              <img src={img.src} alt={`profile-${img.id}`} className="w-[90%] h-[90%] rounded-full object-cover" />
              
              
              {selectedId === img.id && (
                <div className="absolute -top-10 text-[#ff0000] text-[35px] font-black drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]">
                  <CheckOutlined />
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          onClick={() => selectedId && onSelect(selectedId)}
          className="
            w-[200px] h-[55px] rounded-[10px] 
            border border-[#ff1c1c] 
            text-white text-[28px] font-bold
            bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
            shadow-[0_0_25px_rgba(255,0,0,0.5)]
            transition-all hover:scale-105 hover:brightness-125 active:scale-95
          "
        >
          선택하기
        </button>
      </div>
    </div>
  );
};