// src/components/common/gameBackground.jsx
import { useMemo } from "react";
import Galaxy from "./Galaxy";

import alienBg from "../../assets/alienBackground.webp";
import camBg from "../../assets/camBackground.webp";
import morningBg from "../../assets/humanBackground.webp";
import humanBg from "../../assets/morningBackground.webp";
import sysBg from "../../assets/systemBackground.webp";

import GhostCursor from "../InGame/GhostCursor";

export default function LobbyStageBackground({
  stage = "lobby",
  children,
  showNightFog = false,
}) {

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
    /* 1. 최상위 컨테이너: overflow-hidden을 유지하되 화면 꽉 채움 */
    <div className="fixed inset-0 bg-black overflow-hidden w-screen h-screen">
      
      {/* ===== Background (z=0) ===== */}
      {useImageBg ? (
        <div
          className="fixed inset-0 z-0"
          style={{
            backgroundImage: `url(${bgImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            transform: "translateZ(0)",
            willChange: "transform",
            width: "100vw",
            height: "100vh",
          }}
        />
      ) : (
        <div className="fixed inset-0 z-0 w-screen h-screen">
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
      {/* 2. 핵심 수정: 여기서 여백이나 크기 제한이 생기지 않도록 w-full h-full 강제 */}
      <div className="absolute inset-0 z-10 w-full h-full">
        <div
          style={{
            width: "100vw",  /* 100% 대신 vw/vh 사용으로 확실히 고정 */
            height: "100vh",
            position: "relative",
            margin: 0,
            padding: 0,
          }}
        >
          <div className="relative w-full h-full">
            <div className="absolute top-0 left-0 w-full z-20" />
            {/* 3. children(로비 스테이지)이 들어가는 곳도 꽉 채움 */}
            <div className="absolute inset-0 z-10 w-full h-full">{children}</div>
          </div>
        </div>
      </div>

      {showNightFog && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 40,
              background: "rgba(0,0,0,0.95)",
              pointerEvents: "none",
              transition: "none",
              width: "100vw",
              height: "100vh",
            }}
          />

          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 50,
              pointerEvents: "none",
              transition: "none",
            }}
          >
            <GhostCursor
              listenOnWindow={true}
              color="#B19EEF"
              brightness={15}
              edgeIntensity={0}
              mixBlendMode="screen"
              trailLength={5}
              inertia={0.1}
              grainIntensity={0}
              bloomStrength={0.04}
              bloomRadius={0.9}
              bloomThreshold={0.02}
              fadeDelayMs={0}
              fadeDurationMs={0}
              zIndex={50}
            />
          </div>
        </>
      )}
    </div>
  );
}