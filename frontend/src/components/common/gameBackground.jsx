// src/components/common/gameBackground.jsx
import { useLayoutEffect, useMemo, useState } from "react";
import Galaxy from "./Galaxy";

import alienBg from "../../assets/alienBackground.webp";
import camBg from "../../assets/camBackground.webp";
import morningBg from "../../assets/humanBackground.webp";
import humanBg from "../../assets/morningBackground.webp";
import sysBg from "../../assets/systemBackground.webp";

// ✅ GhostCursor
import GhostCursor from "../InGame/GhostCursor";

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 760;

export default function LobbyStageBackground({
  stage = "lobby",
  children,
  // ✅ 추가
  showNightFog = false,
}) {
  const [scale, setScale] = useState(1);

  const updateScale = () => {
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    setScale(Math.min(vw / DESIGN_WIDTH, vh / DESIGN_HEIGHT));
  };

  useLayoutEffect(() => {
    updateScale();

    window.addEventListener("resize", updateScale);

    const vv = window.visualViewport;
    vv?.addEventListener("resize", updateScale);
    vv?.addEventListener("scroll", updateScale);

    const raf1 = requestAnimationFrame(() => {
      updateScale();
      const raf2 = requestAnimationFrame(() => updateScale());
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
      {/* ===== Background (z=0) ===== */}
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

      {/* ===== Content container (z=10) ===== */}
      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <div
          style={{
            width: DESIGN_WIDTH,
            height: DESIGN_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: "center center",
            position: "relative",
          }}
        >
          <div className="relative w-full h-full">
            <div className="absolute top-0 left-0 w-full z-20" />
            <div className="absolute inset-0 z-10 pt-[80px]">{children}</div>
          </div>
        </div>
      </div>

      {/* =======================================================
         ✅ NIGHT && HUMAN 일 때만: 전체 화면 어둠 + GhostCursor
         - 어둠(z=40)
         - GhostCursor(z=50) : screen blend로 어둠을 밝힘 (커서 주변이 보이게)
         ======================================================= */}
      {showNightFog && (
        <>
          {/* 어둠(전체 화면) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 40,
              background: "rgba(0,0,0,0.95)",
              pointerEvents: "none",
            }}
          />

          {/* GhostCursor (전체 화면) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 50,
              pointerEvents: "none",
            }}
          >
            <GhostCursor
              listenOnWindow={true}
              // Visuals
              color="#B19EEF"
              brightness={15} // ✅ 커서 주변 “보이는 정도”
              edgeIntensity={0}
              mixBlendMode="screen" // ✅ 어둠 위에서 밝히기
              // Trail and motion
              trailLength={5} // ✅ 연기 길이(취향)
              inertia={0.1} // ✅ 잔상(취향)
              // Post-processing
              grainIntensity={0} // ✅ 잡티 제거
              bloomStrength={0.04} // ✅ 빛 번짐(원하면 올려)
              bloomRadius={0.9}
              bloomThreshold={0.02}
              // Fade-out
              fadeDelayMs={200}
              fadeDurationMs={800}
              // Layer
              zIndex={50}
            />
          </div>
        </>
      )}
    </div>
  );
}
