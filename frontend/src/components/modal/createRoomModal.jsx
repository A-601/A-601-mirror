import { useState } from "react";

export default function CreateRoomModal ({ isOpen, onClose, onSubmit }) {
  const [roomName, setRoomName] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(6);
  const [isPrivate, setIsPrivate] = useState(false);
  const [pin, setPin] = useState("");

  const capacityOptions = [
    { value: 6, label: "6" },
    { value: 8, label: "8" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ roomName, roomCapacity, isPrivate, pin: isPrivate ? pin : null });
    handleClose();
  };

  const handleClose = () => {
    setRoomName("");
    setRoomCapacity(6);
    setIsPrivate(false);
    setPin("");
    onClose();
  };

  if (!isOpen) return null;

  // 공통 스타일
  const inputBgStyle = "bg-[#0c0713]/60 backdrop-blur-sm rounded-[10px] border border-[#ff0000]/30 shadow-inner focus:border-[#ff0000]/60 focus:shadow-[0_0_10px_rgba(255,0,0,0.3)] outline-none transition-all";
  const labelStyle = "w-[100px] font-normal text-white text-[22px] text-left"; // 라벨 너비 고정
  const inputWidthStyle = "w-[380px]"; 
  const buttonBaseStyle = "w-[182px] h-[54px] rounded-[10px] border border-[#ff0000]/20 font-medium text-[22px] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      {/* Modal Box */}
      <div 
        className="relative bg-[#0c0713e6] rounded-[24px] border border-[#ff0000] shadow-[0px_0px_40px_rgba(83,7,14,0.6)] p-[40px] flex flex-col items-center justify-center"
        style={{ width: '700px', height: '600px' }}
      >

        <form onSubmit={handleSubmit} className="flex flex-col gap-[25px] items-center w-full">
          
          <div className="flex items-center justify-center w-full gap-[20px]">
            <label className={labelStyle}>방 이름</label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className={`${inputWidthStyle} h-[52px] px-[15px] text-white text-[18px] placeholder:opacity-30 ${inputBgStyle}
              border-2
              `}
              
              required
            />
          </div>

          {/* 방 인원 */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>방 인원</span>
            <div className="flex gap-[16px] w-[380px]"> {/* input과 너비 맞춤 */}
              {capacityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setRoomCapacity(option.value)}
                  className={`${buttonBaseStyle} flex-1 ${
                    roomCapacity === option.value
                        ? "bg-gradient-to-br from-[#cc0000] to-[#8b0000] border-[#ff0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                        : "bg-[#1a0b16]/70 border-[#d50a0a8a] text-[#ffffff33]"
                  }
                  border-2
                  `}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* 잠금 */}
          <div className="flex items-center justify-center w-full gap-[20px]">
            <span className={labelStyle}>잠금</span>
            <div className="flex gap-[16px] w-[380px]">
              {["공개", "비공개"].map((type) => {
                const isSelected = type === "비공개" ? isPrivate : !isPrivate;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setIsPrivate(type === "비공개")}
                    className={`${buttonBaseStyle} flex-1 border-2 ${
                      isSelected
                        ? "bg-gradient-to-br from-[#cc0000] to-[#8b0000] border-[#ff0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.4)]"
                        : "bg-[#1a0b16]/70 border-[#d50a0a8a] text-[#ffffff33]"
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          {/* PIN: 비공개 시에만 렌더링하거나 높이 유지 */}
          <div className={`flex items-center justify-center w-full gap-[20px] transition-all duration-300 ${isPrivate ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
            <label className={labelStyle}>PIN</label>
            <input
              type="text"
              value={pin}
              placeholder="숫자 4자리"
              onChange={(e) => setPin(e.target.value)}
              className={`${inputWidthStyle} h-[52px] px-[15px] text-white text-[18px] placeholder:opacity-70 ${inputBgStyle}
              border-2`}
              disabled={!isPrivate}
            />
          </div>

          {/* 하단 버튼 영역 */}
          <div className="flex justify-center gap-[30px] mt-[20px]">
            <button
            type="button"
            onClick={handleClose}
            className="w-[160px] h-[56px] rounded-[10px] border border-solid border-[#ff1c1c] shadow-[0px_4px_33.1px_20px_#f8747433] bg-[radial-gradient(50%_50%_at_49%_50%,rgba(180,0,0,0.7)_4%,rgba(90,3,9,1)_29%,rgba(12,7,19,1)_100%)] font-medium text-white text-[22px]"
            >
            취소
            </button>
            <button
                type="submit"
                className="w-[160px] h-[56px] rounded-[10px] border border-solid border-[#ff1c1c] bg-gradient-to-b from-[#ff0000] via-[#890309] to-[#0c0713] text-white text-[22px] font-medium shadow-[0px_0px_20px_#f87474]"
            >
                생성완료
            </button>
          </div>
        </form>
      </div>
    </div>
    
  );
};

