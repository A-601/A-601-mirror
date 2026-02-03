import { CheckOutlined, CloseOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";

const assetUrls = import.meta.glob("/src/assets/*.webp", {
  eager: true,
  as: "url",
});

const profileImages = Array.from({ length: 8 }, (_, i) => {
  const id = i + 1;
  const key = `/src/assets/${id}.webp`;
  return {
    id,
    src: assetUrls[key],
    name: `Profile ${id}`,
  };
});

export default function SelectProfileModal({ isOpen, onSelect, onClose }) {
  const [selectedId, setSelectedId] = useState(null);

  const [readyMap, setReadyMap] = useState(() => ({}));
  const [errorMap, setErrorMap] = useState(() => ({}));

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

  /* =========================
   * demo.html 테마 + ✅ 각진 UI(rounded 제거)
   * 기능/로직은 그대로
   * ========================= */
  const panelStyle = `
    relative !w-[680px] h-[520px]
    rounded-none
    overflow-hidden
    flex flex-col items-center
    p-[35px]

    bg-[#1a1010]
    border-[4px] border-[#331111]
    shadow-[inset_0_0_50px_rgba(0,0,0,0.80),_0_0_30px_rgba(255,0,0,0.18)]
  `;

  const titleWrapStyle = `
    !mt-10 !mb-8 !px-8 !py-2
    rounded-none
    bg-[rgba(20,0,0,0.60)]
    border border-[rgba(255,0,0,0.25)]
    shadow-[inset_0_0_30px_rgba(255,0,0,0.18)]
  `;

  const ctaStyle = `
    relative overflow-hidden
    w-[200px] h-[55px]
    rounded-none
    border-2 border-[#ff0000]
    bg-transparent
    text-[#ff0000] text-[26px] font-bold
    shadow-[0_0_15px_rgba(255,0,0,0.20)]
    transition-all duration-300
    hover:bg-[rgba(255,0,0,0.20)]
    hover:shadow-[0_0_20px_rgba(255,0,0,0.55)]
    active:scale-95
    before:content-['']
    before:absolute before:top-0 before:left-[-120%]
    before:w-full before:h-full
    before:bg-[linear-gradient(90deg,transparent,rgba(255,0,0,0.45),transparent)]
    before:transition-all before:duration-500
    hover:before:left-[120%]
  `;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className={panelStyle}>
        {/* 배경 라디얼 + 스캔라인(테마) */}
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

        {/* 볼트 데코 */}
        <div
          className="
            pointer-events-none
            absolute top-[10px] left-[10px]
            w-[15px] h-[15px]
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
            rounded-none
            bg-[#220505] border-2 border-[#552222]
            shadow-[inset_2px_2px_5px_rgba(0,0,0,0.80)]
          "
        />

        {/* 실제 컨텐츠 */}
        <div className="relative z-[1] w-full h-full flex flex-col items-center">
          <button
            onClick={onClose}
            className="
              absolute top-5 right-8
              text-white/40 text-[32px]
              cursor-pointer
              hover:text-[#ff0000]
              transition-all duration-200
              active:scale-90
            "
          >
            <CloseOutlined />
          </button>

          <div className={titleWrapStyle}>
            <span
              className="
                text-[#fff0f0] text-[22px]
                font-['Orbitron',sans-serif]
                tracking-wider
                drop-shadow-[0_0_8px_rgba(255,255,255,0.18)]
              "
            >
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
                    w-[100px] h-[100px]
                    rounded-none
                    border-2
                    flex items-center justify-center overflow-hidden
                    bg-[rgba(20,0,0,0.55)]
                    shadow-[inset_0_0_18px_rgba(255,0,0,0.12)]
                    ${
                      selectedId === img.id
                        ? "border-[#ff0000] scale-110 shadow-[0_0_20px_rgba(255,0,0,0.55)]"
                        : "border-[#ff0000]/20 hover:border-[#ff0000]/60 scale-100"
                    }
                  `}
                >
                  {/* 로딩 전: 스켈레톤 */}
                  {!ready && !errored && (
                    <div className="absolute inset-0 rounded-none bg-white/5 animate-pulse" />
                  )}

                  {/* 에러: 대체 UI */}
                  {errored && (
                    <div className="w-[90%] h-[90%] rounded-none bg-[#1a0b0b] border border-[#ff0000]/40 flex items-center justify-center text-white/60 text-[12px]">
                      이미지 오류
                    </div>
                  )}

                  {/* 준비 완료된 경우에만 img 렌더 */}
                  {ready && !errored && (
                    <img
                      src={img.src}
                      alt={`profile-${img.id}`}
                      className="w-[90%] h-[90%] rounded-none object-cover"
                      draggable={false}
                    />
                  )}

                  {selectedId === img.id && (
                    <div className="absolute -top-10 text-[#ff0000] text-[35px] font-black drop-shadow-[0_0_8px_rgba(255,0,0,0.55)]">
                      <CheckOutlined />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button
            onClick={() => selectedId && onSelect(selectedId)}
            className={ctaStyle}
          >
            선택하기
          </button>
        </div>
      </div>
    </div>
  );
}
