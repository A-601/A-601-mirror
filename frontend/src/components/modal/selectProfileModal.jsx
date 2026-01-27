import { useEffect, useState } from "react";
import { CheckOutlined, CloseOutlined } from "@ant-design/icons";

const assetUrls = import.meta.glob("/src/assets/*.webp", {
  eager: true,
  as: "url",
});

const profileImages = Array.from({ length: 8 }, (_, i) => {
  const id = i + 1;
  const key = `/src/assets/${id}.webp`;
  return {
    id,
    src: assetUrls[key], // 배포에서도 동작하는 실제 URL
    name: `Profile ${id}`,
  };
});

export default function SelectProfileModal({ isOpen, onSelect, onClose }) {
  const [selectedId, setSelectedId] = useState(null);

  // 모달 오픈 시, 이미지 preload + decode 완료된 것만 표시
  const [readyMap, setReadyMap] = useState(() => ({})); // { [id]: true }
  const [errorMap, setErrorMap] = useState(() => ({})); // { [id]: true }

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    // 모달 열릴 때마다 초기화(원하면 유지해도 됨)
    setReadyMap({});
    setErrorMap({});

    const preloadOne = async (img) => {
      try {
        await new Promise((resolve, reject) => {
          const im = new Image();
          im.onload = () => resolve();
          im.onerror = () => reject(new Error(`Image load failed: ${img.src}`));
          im.src = img.src;
        });

        const im2 = new Image();
        im2.src = img.src;
        if (im2.decode) {
          await im2.decode();
        }

        if (!cancelled) {
          setReadyMap((prev) => ({ ...prev, [img.id]: true }));
        }
      } catch {
        if (!cancelled) {
          setErrorMap((prev) => ({ ...prev, [img.id]: true }));
        }
      }
    };

    profileImages.forEach(preloadOne);

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="relative !w-[680px] h-[520px] bg-[#0c0713e6] rounded-[32px] border border-solid border-[#ff0000] shadow-[0px_4px_20px_15px_rgba(83,7,14,0.7)] flex flex-col items-center p-[35px]">
        <button
          onClick={onClose}
          className="absolute top-5 right-8 text-white/40 text-[32px] cursor-pointer hover:text-[#ff0000] transition-all duration-200 active:scale-90"
        >
          <CloseOutlined />
        </button>

        <div className="!mt-10 !mb-8 !px-8 !py-2 border border-[#ff0000]/50 rounded-full bg-[#1a0b0b] ">
          <span className="text-white text-[22px] font-medium tracking-wider">
            원하는 프로필을 골라주세요
          </span>
        </div>

        <div className="grid grid-cols-4 gap-x-10 gap-y-10 !mb-12">
          {profileImages.map((img) => {
            const ready = !!readyMap[img.id];
            const errored = !!errorMap[img.id];

            return (
              <div
                key={img.id}
                onClick={() => setSelectedId(img.id)}
                className={`
                  relative cursor-pointer transition-all duration-300 ease-out
                  w-[100px] h-[100px] rounded-full border-2 flex items-center justify-center overflow-hidden
                  ${
                    selectedId === img.id
                      ? "border-[#ff0000] scale-115 shadow-[0_0_20px_rgba(255,0,0,0.9)]"
                      : "border-[#ff0000]/20 hover:border-[#ff0000]/60 scale-100"
                  }
                `}
              >
                {/* 로딩 전: 스켈레톤 */}
                {!ready && !errored && (
                  <div className="absolute inset-0 rounded-full bg-white/5 animate-pulse" />
                )}

                {/* 에러: 대체 UI */}
                {errored && (
                  <div className="w-[90%] h-[90%] rounded-full bg-[#1a0b0b] border border-[#ff0000]/40 flex items-center justify-center text-white/60 text-[12px]">
                    이미지 오류
                  </div>
                )}

                {/* ✅ 준비 완료된 경우에만 img 렌더 */}
                {ready && !errored && (
                  <img
                    src={img.src}
                    alt={`profile-${img.id}`}
                    className="w-[90%] h-[90%] rounded-full object-cover"
                    draggable={false}
                  />
                )}

                {selectedId === img.id && (
                  <div className="absolute -top-10 text-[#ff0000] text-[35px] font-black drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]">
                    <CheckOutlined />
                  </div>
                )}
              </div>
            );
          })}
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
}
