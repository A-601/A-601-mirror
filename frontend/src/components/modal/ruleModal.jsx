import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import { useEffect, useMemo, useState } from "react";

// ✅ assets/rule-1.webp ~ rule-13.webp
// Vite 환경이면 아래처럼 new URL로 안전하게 가져올 수 있어요.
const buildRuleImages = () =>
  Array.from(
    { length: 13 },
    (_, i) => new URL(`../../assets/rule_${i + 1}.webp`, import.meta.url).href,
  );

export default function RuleModal({ isOpen, onClose }) {
  const ruleImages = useMemo(() => buildRuleImages(), []);
  const total = ruleImages.length;

  const [currentIndex, setCurrentIndex] = useState(0);

  // ✅ 모달 닫힐 때 인덱스 초기화 유지 (기존 의도 유지)
  useEffect(() => {
    if (!isOpen) setCurrentIndex(0);
  }, [isOpen]);

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total); // ✅ 1에서 왼쪽 -> 13
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % total); // ✅ 13에서 오른쪽 -> 1
  };

  const handleComplete = () => {
    setCurrentIndex(0);
    onClose?.();
  };

  const handleClose = () => {
    setCurrentIndex(0);
    onClose?.();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={handleClose} />

      {/* Modal Container */}
      <div className="relative z-10">
        {/* Modal Box */}
        <div
          className="relative bg-[#0c0713e6] rounded-[28px] border border-solid border-[#ff0000] shadow-[0px_4px_34.5px_29px_#53070e8f]"
          style={{ width: "937px", height: "584px" }}
        >
          {/* 콘텐츠 영역 */}
          <div className="absolute top-[34px] left-[34px] w-[865px] h-[426px] bg-[#6b6b6b57] rounded-[19px] overflow-hidden">
            <img
              src={ruleImages[currentIndex]}
              alt={`룰 설명 ${currentIndex + 1}`}
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          </div>

          {/* 하단 버튼 영역 */}
          <div className="absolute bottom-[31px] left-0 right-0 flex items-center justify-center gap-[20px]">
            {/* 이전 버튼 */}
            <button
              onClick={handlePrevious}
              className="w-[55px] h-[55px] border-2 border-solid border-[#ff0000] rounded-[18.8px] transition-transform hover:scale-105 active:scale-95 flex items-center justify-center"
              aria-label="이전"
            >
              <LeftOutlined style={{ fontSize: "40px", color: "white" }} />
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
              <RightOutlined style={{ fontSize: "40px", color: "white" }} />
            </button>
          </div>

          {/* (선택) 페이지 인디케이터 */}
          {/* <div className="absolute bottom-[112px] left-0 right-0 flex items-center justify-center text-white/80 text-[16px]">
            {currentIndex + 1} / {total}
          </div> */}
        </div>
      </div>
    </div>
  );
}
