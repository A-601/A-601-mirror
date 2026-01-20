import { useState } from "react";
import { CloseOutlined, VideoCameraAddOutlined } from '@ant-design/icons';

export const DeviceSettingModal = ({ isOpen, onClose, onComplete }) => {
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="relative w-[680px] h-[520px] bg-[#0c0713e6] rounded-[32px] border border-solid border-[#ff0000] shadow-[0px_4px_40px_15px_rgba(83,7,14,0.7)] flex flex-col items-center p-[35px]">
        
        {/* 닫기 버튼 */}
        <button 
          onClick={onClose}
          className="absolute top-5 right-8 text-white/40 text-[32px] hover:text-[#ff0000] transition-all"
        >
          <CloseOutlined />
        </button>

        {/* 타이틀 */}
        <div className="mb-10 px-10 py-2 border border-[#ff0000]/50 rounded-full bg-[#1a0b0b]">
          <span className="text-white text-[22px] font-bold tracking-widest">기기 세팅</span>
        </div>

        <div className="w-full flex flex-col gap-6 px-10">
          
          {/* 비디오 섹션 */}
          <div className="flex items-center gap-6">
            {/* 비디오 프리뷰 박스*/}
            <div className="flex-1 h-[160px] bg-[#6b6b6b57] rounded-[19px] flex items-center justify-center relative border border-white/5">
              {!videoEnabled && (
                 <div className="relative flex items-center justify-center opacity-30">
                    <VideoCameraAddOutlined className="text-white text-4xl" />
                    <div className="absolute w-12 h-[2px] bg-red-600 rotate-45" />
                 </div>
              )}
              {videoEnabled && (
                <div className="text-white/20 animate-pulse text-sm">카메라 미리보기 활성화됨</div>
              )}
            </div>

            {/* 비디오 제어 버튼 */}
            <button
              onClick={() => setVideoEnabled(!videoEnabled)}
              className={`w-[180px] h-[55px] rounded-xl border border-solid transition-all duration-300 flex flex-col items-center justify-center flex-none
                ${videoEnabled ? 'border-[#ff0000] bg-[#ff000020] shadow-[0_0_15px_rgba(255,0,0,0.2)]' : 'border-white/20 bg-transparent'}`}
            >
              <span className="text-white/60 text-[12px] font-light uppercase tracking-tighter">Video</span>
              <span className="text-white text-[20px] font-bold [text-shadow:0px_4px_4px_#04040491]">
                {videoEnabled ? "OFF" : "ON"}
              </span>
            </button>
          </div>

          {/* 음성 섹션 */}
          <div className="flex items-center gap-6">
            <div className="flex-1 h-[55px] bg-[#6b6b6b57] rounded-[19px] relative overflow-hidden border border-white/5">
              <div 
                className="h-full bg-[#fa242457] shadow-[0_0_20px_rgba(250,36,36,0.3)] transition-all duration-500 ease-out"
                style={{ width: audioEnabled ? "70%" : "0%" }}
              />
            </div>

            {/* 음성 제어 버튼 */}
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={`w-[180px] h-[55px] rounded-xl border border-solid transition-all duration-300 flex flex-col items-center justify-center flex-none
                ${audioEnabled ? 'border-[#ff0000] bg-[#ff000020] shadow-[0_0_15px_rgba(255,0,0,0.2)]' : 'border-white/20 bg-transparent'}`}
            >
              <span className="text-white/60 text-[12px] font-light uppercase tracking-tighter">Audio</span>
              <span className="text-white text-[20px] font-bold [text-shadow:0px_4px_4px_#04040491]">
                {audioEnabled ? "OFF" : "ON"}
              </span>
            </button>
          </div>
        </div>

        {/* 완료 버튼 */}
        <button
          onClick={() => onComplete && onComplete({ videoEnabled, audioEnabled })}
          className="
            mt-auto w-[180px] h-[55px] rounded-[10px] 
            border border-[#ff1c1c] 
            text-white text-[24px] font-bold
            bg-[radial-gradient(circle_at_center,rgba(255,0,0,1)_0%,rgba(137,3,9,1)_29%,rgba(12,7,19,1)_100%)]
            shadow-[0_0_20px_rgba(255,0,0,0.3)]
            transition-all hover:scale-105 active:scale-95
          "
        >
          완료
        </button>
      </div>
    </div>
  );
};