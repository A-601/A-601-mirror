import { useEffect, useMemo, useRef, useState } from "react";
import { useAppStore } from "../../store";

import xMark from "../../assets/x.webp";

import a1 from "../../assets/1.webp";
import a2 from "../../assets/2.webp";
import a3 from "../../assets/3.webp";
import a4 from "../../assets/4.webp";
import a5 from "../../assets/5.webp";
import a6 from "../../assets/6.webp";
import a7 from "../../assets/7.webp";
import a8 from "../../assets/8.webp";

import testAlien from "../../assets/alien_win.mp4";
import testHuman from "../../assets/human_win.mp4";

const avatars = [a1, a2, a3, a4, a5, a6, a7, a8];

function buildPlayers(count) {
  if (count === 6) {
    return [
      { name: "연구자", role: "researcher", img: avatars[2] },
      { name: "연구자", role: "researcher", img: avatars[3] },
      { name: "연구자", role: "researcher", img: avatars[4] },
      { name: "영상 엔지니어", role: "video_engineer", img: avatars[7] },
      { name: "보안 엔지니어", role: "security_engineer", img: avatars[6] },
      { name: "외계인", role: "alien", img: avatars[0] },
    ];
  }

  return [
    { name: "연구자", role: "researcher", img: avatars[2] },
    { name: "연구자", role: "researcher", img: avatars[3] },
    { name: "연구자", role: "researcher", img: avatars[4] },
    { name: "영상 엔지니니어", role: "video_engineer", img: avatars[7] },
    { name: "보안 엔지니어", role: "security_engineer", img: avatars[6] },
    { name: "밀항자", role: "stowaway", img: avatars[5] },
    { name: "외계인", role: "alien", img: avatars[0] },
    { name: "외계인", role: "alien", img: avatars[1] },
  ];
}

export default function Ending() {
  const winnerTeam = useAppStore((s) => s.gameOverWinnerTeam);
  const gameOverUserList = useAppStore((s) => s.gameOverUserList);

  // ✅ 결과 화면 종료 트리거
  const completeEnding = useAppStore((s) => s.completeEnding);

  const winner = /alien/i.test(String(winnerTeam ?? "")) ? "alien" : "citizen";

  const [videoDone, setVideoDone] = useState(false);
  const [resultMinShownDone, setResultMinShownDone] = useState(false);

  const exitTimerRef = useRef(null);

  // ✅ 영상 중 4초 뒤 자막(타이핑)
  const subtitleTimerRef = useRef(null);
  const typingTimerRef = useRef(null);

  const [showSubtitle, setShowSubtitle] = useState(false);
  const [displayedSubtitle, setDisplayedSubtitle] = useState("");
  const [subtitleTypingDone, setSubtitleTypingDone] = useState(false);

  const subtitleText = useMemo(() => {
    return winner === "alien"
      ? "외계인이 승리했습니다."
      : "인간이 승리했습니다.";
  }, [winner]);

  const subtitleColor = useMemo(() => {
    return winner === "alien" ? "#ff3333" : "#ffb020";
  }, [winner]);

  /* =========================================================
     ✅ Morning/Night 동일 반응형 (고정 캔버스 + scale)
     - Ending은 fixed overlay 이므로: viewport(전체) → sizer → root(1280x760 고정) 구조로 감싼다.
     - 기존 modalBoxClass(1200 제한)도 유지되는데, root 안에 들어가므로 전체가 축소/확대됨.
     ========================================================= */
  const BASE_W = 1280;
  const BASE_H = 760;
  const FIXED_PADDING = 30;
  const MIN_SCALE = 0.6;

  const stageRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      const cr = entries[0]?.contentRect;
      if (!cr) return;

      const w = cr.width;
      const h = cr.height;

      const availW = Math.max(0, w - FIXED_PADDING * 2);
      const availH = Math.max(0, h - FIXED_PADDING * 2);

      const sByH = availH / BASE_H;
      const sByW = availW / BASE_W;

      const raw = Math.min(sByH, sByW, 1);
      const next = Math.max(raw, MIN_SCALE);

      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 승리팀 바뀌면(새 게임 결과) 영상부터 다시 + 자막 상태도 리셋
  useEffect(() => {
    setVideoDone(false);
    setResultMinShownDone(false);

    setShowSubtitle(false);
    setDisplayedSubtitle("");
    setSubtitleTypingDone(false);

    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (subtitleTimerRef.current) {
      clearTimeout(subtitleTimerRef.current);
      subtitleTimerRef.current = null;
    }
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, [winnerTeam]);

  const introVideoSrc = useMemo(() => {
    return winner === "alien" ? testAlien : testHuman;
  }, [winner]);

  // ✅ 영상 시작될 때 4초 타이머로 자막 등장
  useEffect(() => {
    if (videoDone) return;

    setShowSubtitle(false);
    setDisplayedSubtitle("");
    setSubtitleTypingDone(false);

    if (subtitleTimerRef.current) clearTimeout(subtitleTimerRef.current);
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);

    subtitleTimerRef.current = setTimeout(() => {
      setShowSubtitle(true);
    }, 4000);

    return () => {
      if (subtitleTimerRef.current) {
        clearTimeout(subtitleTimerRef.current);
        subtitleTimerRef.current = null;
      }
    };
  }, [introVideoSrc, videoDone]);

  // ✅ 타이핑 애니메이션
  useEffect(() => {
    if (!showSubtitle || !subtitleText) return;

    setDisplayedSubtitle("");
    setSubtitleTypingDone(false);

    let idx = 0;
    typingTimerRef.current = setInterval(() => {
      if (idx < subtitleText.length) {
        setDisplayedSubtitle(subtitleText.slice(0, idx + 1));
        idx += 1;
      } else {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
        setSubtitleTypingDone(true);
      }
    }, 80);

    return () => {
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [showSubtitle, subtitleText]);

  const players = useMemo(() => {
    if (Array.isArray(gameOverUserList) && gameOverUserList.length > 0) {
      return gameOverUserList.map((u, idx) => {
        const name = String(
          u?.nickName ?? u?.nickname ?? `Player${u?.userId ?? idx + 1}`,
        );
        const originalRoleRaw = String(u?.role ?? u?.team ?? "").trim();
        const originalRole = originalRoleRaw.toUpperCase();

        const role = /ALIEN/.test(originalRole) ? "alien" : "citizen";
        const uid = String(u?.userId ?? u?.id ?? name ?? idx);
        const hash = Array.from(uid).reduce(
          (acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0,
          0,
        );

        let roleKey = "researcher";
        if (/ALIEN/.test(originalRole)) roleKey = "alien";
        else if (/VIDEO/.test(originalRole)) roleKey = "video_engineer";
        else if (/SYSTEM|SECURITY/.test(originalRole))
          roleKey = "security_engineer";
        else if (/PIRATE|STOWAWAY/.test(originalRole)) roleKey = "stowaway";
        else if (/HUMAN|RESEARCH/.test(originalRole)) roleKey = "researcher";

        const roleAvatarMap = {
          alien: [a1, a2],
          researcher: [a3, a4, a5],
          stowaway: [a6],
          security_engineer: [a7],
          video_engineer: [a8],
        };
        const pool = roleAvatarMap[roleKey] || avatars;
        const img = pool[hash % pool.length];

        const roleLabelMap = {
          alien: "외계인",
          researcher: "연구자",
          stowaway: "밀항자",
          security_engineer: "보안 엔지니어",
          video_engineer: "영상 엔지니어",
        };

        const displayRole = roleLabelMap[roleKey] ?? originalRoleRaw ?? role;

        return {
          id: uid,
          name,
          role,
          img,
          originalRole: originalRoleRaw,
          displayRole,
        };
      });
    }
    return buildPlayers(8);
  }, [gameOverUserList]);

  const count = players.length;

  const showResultUI = videoDone;

  // ✅ 결과 UI가 뜬 뒤 "최소 5초" 보장 후 completeEnding() 호출
  useEffect(() => {
    if (!showResultUI) return;
    if (exitTimerRef.current) return;

    exitTimerRef.current = setTimeout(() => {
      setResultMinShownDone(true);
      try {
        completeEnding?.();
      } finally {
        exitTimerRef.current = null;
      }
    }, 5000);

    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [showResultUI, completeEnding]);

  const modalBoxClass =
    "origin-center w-[95%] h-[85%] max-w-[1200px] rounded-xl overflow-hidden relative";

  return (
    <div className="fixed inset-0 z-50">
      <style>{`
        /* ✅✅✅ 동일 패턴: overlay viewport */
        .ending-viewport {
          width: 100%;
          height: 100%;
          min-height: 0;
          box-sizing: border-box;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: ${FIXED_PADDING}px;
          overflow: visible;
          position: relative;
        }

        .ending-sizer {
          width: calc(${BASE_W}px * var(--ending-scale, 1));
          height: calc(${BASE_H}px * var(--ending-scale, 1));
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .ending-root {
          width: ${BASE_W}px;
          height: ${BASE_H}px;

          transform: scale(var(--ending-scale, 1));
          transform-origin: center center;

          display: flex;
          align-items: center;
          justify-content: center;

          position: relative;
          overflow: visible;
        }
      `}</style>

      {/* ✅ 배경은 항상 동일(스케일 밖) */}
      <div className="absolute inset-0 bg-black" />

      {/* ✅ viewport 기준(ResizeObserver) */}
      <div
        ref={stageRef}
        className="ending-viewport"
        style={{ ["--ending-scale"]: scale }}
      >
        <div className="ending-sizer">
          <div className="ending-root">
            {/* ✅ 영상/결과UI 모두 같은 사이즈 박스에 넣음 */}
            {!videoDone ? (
              <div className={`${modalBoxClass} z-[60]`}>
                <style>{`
                  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;800&display=swap');

                  @keyframes subtitleFadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                  }
                  @keyframes blinkCaret {
                    from, to { border-color: transparent; }
                    50% { border-color: ${subtitleColor}; }
                  }
                `}</style>

                <video
                  key={introVideoSrc}
                  src={introVideoSrc}
                  autoPlay
                  playsInline
                  onEnded={() => setVideoDone(true)}
                  onError={() => setVideoDone(true)}
                  className="w-full h-full object-cover"
                />

                {/* ✅ 4초 뒤부터 나오는 하단 그라데이션(가독성) */}
                {showSubtitle && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: "34%",
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.90) 0%, rgba(0,0,0,0.65) 45%, rgba(0,0,0,0) 100%)",
                      pointerEvents: "none",
                    }}
                  />
                )}

                {/* ✅ 4초 뒤부터 타이핑 자막 */}
                {showSubtitle && (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      bottom: "64px",
                      transform: "translateX(-50%)",
                      zIndex: 10,
                      textAlign: "center",
                      padding: "18px 28px",
                      pointerEvents: "none",
                      animation: "subtitleFadeIn 0.45s ease-out both",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: "'Orbitron','Malgun Gothic',sans-serif",
                        fontSize: "28px",
                        fontWeight: 800,
                        letterSpacing: "2px",
                        whiteSpace: "nowrap",
                        color: subtitleColor,
                        textShadow:
                          winner === "alien"
                            ? "0 0 20px rgba(255,51,51,0.65), 0 2px 6px rgba(0,0,0,0.85)"
                            : "0 0 20px rgba(255,176,32,0.55), 0 2px 6px rgba(0,0,0,0.85)",
                        borderRight: subtitleTypingDone
                          ? "none"
                          : `3px solid ${subtitleColor}`,
                        animation: subtitleTypingDone
                          ? "none"
                          : "blinkCaret 0.6s step-end infinite",
                        paddingRight: subtitleTypingDone ? 0 : 8,
                      }}
                    >
                      {displayedSubtitle}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className={`${modalBoxClass} z-[60] p-10 text-white text-center flex flex-col justify-center ${
                  winner === "alien" ? "modal-alien" : "modal-human"
                }`}
                onClick={(e) => e.stopPropagation()}
                style={{
                  backgroundColor: "transparent",
                  animationName: "modalPop",
                  animationDuration: "420ms",
                  animationTimingFunction: "cubic-bezier(.2,.9,.2,1)",
                  animationFillMode: "both",
                }}
              >
                <style>{`
                  @keyframes modalPop {0%{opacity:0;transform:translateY(18px) scale(.96)}60%{transform:translateY(-6px) scale(1.02)}100%{opacity:1;transform:translateY(0) scale(1)}}
                  @keyframes avatarPop {0%{opacity:0;transform:translateY(18px) scale(.92)}60%{opacity:1;transform:translateY(-6px) scale(1.02)}100%{opacity:1;transform:translateY(0) scale(1)}}
                  @keyframes alienPulse {from{transform:scale(1);box-shadow:0 0 0 rgba(113,12,4,0)}to{transform:scale(1.03);box-shadow:0 20px 60px rgba(113,12,4,0.18)}}
                  @keyframes humanPulse {from{transform:scale(1);box-shadow:0 0 0 rgba(255,200,80,0)}to{transform:scale(1.025);box-shadow:0 22px 64px rgba(255,200,80,0.12)}}
                  @keyframes spotlightIn {0%{opacity:0;transform:translateX(-50%) scale(.48)}50%{opacity:0.8;transform:translateX(-50%) scale(1.18)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
                  @keyframes xPop {0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}60%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}100%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}}
                `}</style>

                {winner === "alien" ? (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "-40px",
                      transform: "translateX(-50%)",
                      width: "110%",
                      height: "420px",
                      pointerEvents: "none",
                      borderRadius: "50%",
                      filter: "blur(36px) saturate(80%)",
                      background: "transparent",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "-40px",
                      transform: "translateX(-50%)",
                      width: "110%",
                      height: "420px",
                      pointerEvents: "none",
                      borderRadius: "50%",
                      filter: "blur(40px) saturate(120%)",
                      background: "transparent",
                      animationName: "spotlightIn",
                      animationDuration: "520ms",
                      animationTimingFunction: "cubic-bezier(.2,.9,.2,1)",
                      animationFillMode: "both",
                    }}
                  />
                )}

                <div
                  className={`${
                    count === 6 ? "grid grid-cols-3" : "grid grid-cols-4"
                  } gap-10 justify-center mt-20`}
                  style={{ justifyItems: "center" }}
                >
                  {players.map((p, idx) => {
                    const isWinner =
                      winner === "alien"
                        ? p.role === "alien"
                        : p.role !== "alien";

                    const avatarPopDelay = `${idx * 80}ms`;
                    const basePop = `avatarPop 420ms cubic-bezier(.2,.9,.2,1) ${avatarPopDelay} both`;
                    const pulse =
                      winner === "alien"
                        ? "alienPulse 1400ms ease-in-out 160ms infinite alternate"
                        : "humanPulse 1400ms ease-in-out 160ms infinite alternate";
                    const avatarAnimation = isWinner
                      ? `${basePop}, ${pulse}`
                      : basePop;

                    return (
                      <div
                        key={p.id ?? idx}
                        className={`${
                          isWinner
                            ? `scale-[1.03] ${
                                winner === "alien" ? "z-10" : ""
                              } shadow-2xl border border-white/6`
                            : "opacity-80 filter grayscale-[4%] scale-[0.995]"
                        } w-full max-w-[240px] p-5 rounded-lg flex flex-col items-center`}
                        style={{ animation: avatarAnimation }}
                      >
                        <div
                          className="relative inline-block"
                          style={{ padding: "6px", borderRadius: "12px" }}
                        >
                          <img
                            src={p.img}
                            alt={p.name}
                            className="w-36 h-36 object-cover rounded-md mb-2"
                            style={{
                              backgroundColor: "transparent",
                              display: "block",
                              borderRadius: "8px",
                              boxShadow: "none",
                            }}
                          />

                          {((winner === "citizen" && p.role === "alien") ||
                            (winner === "alien" && p.role !== "alien")) && (
                            <img
                              src={xMark}
                              alt="x"
                              className="absolute left-1/2 top-1/2 pointer-events-none"
                              style={{
                                transform: "translate(-50%, -50%) scale(1.06)",
                                width: "96px",
                                height: "96px",
                                zIndex: 6,
                                animationName: "xPop",
                                animationDuration: "420ms",
                                animationTimingFunction:
                                  "cubic-bezier(.2,.9,.2,1)",
                                animationFillMode: "both",
                              }}
                            />
                          )}
                        </div>
                        <div className="font-semibold text-lg text-white mt-1">
                          {p.displayRole || p.originalRole || p.role}
                        </div>
                        <div className="text-sm text-gray-300">{p.name}</div>
                      </div>
                    );
                  })}
                </div>

                {/* <div className="mt-6 text-xs opacity-50">minShown: {String(resultMinShownDone)}</div> */}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
