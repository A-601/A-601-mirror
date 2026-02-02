import { useEffect } from "react";
import ModalSquare from "../../components/mypage/modalSquare";
import { pauseBgmWithMemory, resumeBgmIfWasPlaying } from "../../utils/bgm";

export default function TutorialModal({ isOpen, onClose }) {
  useEffect(() => {
    if (isOpen) pauseBgmWithMemory();
    else resumeBgmIfWasPlaying();
  }, [isOpen]);

  if (!isOpen) return null;

  const videoPath = "/prologue.mp4"

  const buttonStyle = `
    w-[140px] h-[42px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[18px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_20px_rgba(255,0,0,0.4)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      {/* overflow-hidden과 rounded를 줘서 영상 상단이 모달 곡선에 맞게 잘리도록 함 */}
      <ModalSquare className="p-0 overflow-hidden rounded-[32px]">
        <div className="w-full h-full flex flex-col">
          
          {/* 비디오 컨테이너: 불필요한 padding-top과 !mt-2를 제거했습니다 */}
          <div className="relative w-full bg-black">
            <video
              className="w-full h-auto block"
              autoPlay
              loop
              playsInline
            >
              <source src={videoPath} type="video/mp4" />
              브라우저가 비디오 재생을 지원하지 않습니다.
            </video>
          </div>

          <div className="flex-1 flex items-center justify-center py-6">
            <button type="button" className={buttonStyle} onClick={onClose}>
              넘어가기
            </button>
          </div>
        </div>
      </ModalSquare>
    </div>
  );
}