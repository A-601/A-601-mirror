// src/components/common/lobbyBackground.jsx
import { useLayoutEffect, useMemo, useState } from "react";
import Galaxy from "./Galaxy";

import alienBg from "../../assets/alienBackground.webp";
import camBg from "../../assets/camBackground.webp";
import morningBg from "../../assets/humanBackground.webp";
import humanBg from "../../assets/morningBackground.webp";
import sysBg from "../../assets/systemBackground.webp";
humanBg;

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 760;

export default function LobbyStageBackground({ stage = "lobby", children }) {
  const [scale, setScale] = useState(1);

  const updateScale = () => {
    // visualViewport가 있으면 그 값을 우선 (미세한 뷰포트 변화를 더 정확히 반영)
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    setScale(Math.min(vw / DESIGN_WIDTH, vh / DESIGN_HEIGHT));
  };

  // ✅ 첫 렌더 직전에 계산 + 뷰포트 미세 변화까지 추적
  useLayoutEffect(() => {
    updateScale();

    // 1) 일반 resize
    window.addEventListener("resize", updateScale);

    // 2) visualViewport resize/scroll (크롬에서 주소창/viewport 확정 타이밍 이슈 대응)
    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateScale);
    vv?.addEventListener("scroll", updateScale);

    // 3) mount 직후 레이아웃 확정 타이밍에 한두 번 더 재계산 (DevTools 토글과 유사한 효과)
    const raf1 = requestAnimationFrame(() => {
      updateScale();
      const raf2 = requestAnimationFrame(() => updateScale());
      // cleanup에 raf2 포함하려면 변수로 빼도 됨
      // 여기서는 간단히 캡처
      return () => cancelAnimationFrame(raf2);
    });

    return () => {
      cancelAnimationFrame(raf1);
      window.removeEventListener("resize", updateScale);
      vv?.removeEventListener("resize", updateScale);
      vv?.removeEventListener("scroll", updateScale);
    };
  }, []);

  const bgImage = useMemo(() => {
    if (stage === "morning") return morningBg;
    if (stage === "night_alien") return alienBg;
    if (stage === "night_human") return humanBg;
    if (stage === "night_system") return sysBg;
    if (stage === "night_camera") return camBg;
    return null;
  }, [stage]);

  const useImageBg = Boolean(bgImage);

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      {useImageBg ? (
        <div
          className="absolute inset-0 z-0"
          style={{
            width: "100vw",
            height: "100vh",
            backgroundImage: `url(${bgImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        />
      ) : (
        <div className="absolute inset-0 z-0">
          <Galaxy
            mouseRepulsion
            mouseInteraction
            density={1}
            glowIntensity={0.3}
            saturation={0}
            hueShift={140}
            twinkleIntensity={0.3}
            rotationSpeed={0.1}
            repulsionStrength={0.1}
            autoCenterRepulsion={0}
            starSpeed={0.5}
            speed={1}
          />
        </div>
      )}

      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <div
          style={{
            width: DESIGN_WIDTH,
            height: DESIGN_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "center center",
          }}
        >
          <div className="relative w-full h-full">
            <div className="absolute top-0 left-0 w-full z-20" />
            <div className="absolute inset-0 z-10 pt-[80px]">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
