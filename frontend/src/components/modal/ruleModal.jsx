import { useState } from "react";
import { LeftCircleOutlined, LeftOutlined, RightCircleOutlined, RightOutlined} from '@ant-design/icons';

export default function RuleModal({ isOpen, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => prev + 1);
  };

  const handleComplete = () => {
    console.log("Complete button clicked");
    setCurrentIndex(0); // 인덱스 초기화
    onClose();
  };

  const handleClose = () => {
    setCurrentIndex(0); // 인덱스 초기화
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      {/* Backdrop */}
      <div 
        className="absolute inset-0"
        onClick={handleClose}
      />

      {/* Modal Container */}
      <div className="relative z-10">
        {/* Modal Box */}
        <div 
          className="relative bg-[#0c0713e6] rounded-[28px] border border-solid border-[#ff0000] shadow-[0px_4px_34.5px_29px_#53070e8f]"
          style={{ width: '1237px', height: '784px' }}
        >
          {/* 닫기 버튼 (X) */}
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-[30px] right-[30px] w-[40px] h-[40px] text-white text-[30px] hover:text-[#ff0000] transition-colors z-10"
            aria-label="Close modal"
          >
            ×
          </button>

          {/* 콘텐츠 영역 */}
          <div className="absolute top-[34px] left-[34px] w-[1173px] h-[626px] bg-[#6b6b6b57] rounded-[19px]">
            {/* 여기에 룰 설명 콘텐츠가 들어갑니다 */}
            <div className="w-full h-full flex items-center justify-center text-white text-[24px]">
              룰 설명 페이지 {currentIndex + 1}
            </div>
          </div>

          {/* 하단 버튼 영역 */}
          <div className="absolute bottom-[31px] left-0 right-0 flex items-center justify-center gap-[20px]">
            {/* 이전 버튼 */}
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="w-[55px] h-[55px] border-2 border-solid border-[#ff0000] rounded-[18.8px] transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              aria-label="이전"
            >
              <LeftOutlined style={{ fontSize: '40px', color: 'white' }} />
            </button>

            {/* 완료 버튼 */}
            <button
              onClick={handleComplete}
              className="w-[222px] h-[63px] rounded-[10px] border-1 border-solid border-[#ff1c1c] shadow-[0px_4px_33.1px_20px_#f8747433] bg-[radial-gradient(50%_50%_at_49%_50%,rgba(255,0,0,1)_4%,rgba(137,3,9,1)_29%,rgba(12,7,19,1)_100%)] transition-transform hover:scale-105 active:scale-95 font-small text-white text-[30px]"
              aria-label="완료"
            >
              완료
            </button>

            {/* 다음 버튼 */}
            <button
              onClick={handleNext}
              className="w-[55px] h-[55px] border-2 border-solid border-[#ff0000] rounded-[18.8px] transition-transform hover:scale-105 active:scale-95 flex items-center justify-center"
              aria-label="다음"
            >
              
              <RightOutlined style={{ fontSize: '40px', color: 'white'}} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};