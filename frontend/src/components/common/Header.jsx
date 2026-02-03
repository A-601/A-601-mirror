// src/components/common/Header.jsx
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRightFromBracket, faVolumeOff, faVolumeXmark } from '@fortawesome/free-solid-svg-icons';

import { authService } from "../../api/services/auth.service";
import { switchToMainBgm, pauseBgmWithMemory, resumeBgmIfWasPlaying } from "../../utils/bgm";

import LogoutModal from "../modal/logoutModal";
import TutorialModal from "../modal/tutorialModal";

export default function Header() {
  const navigate = useNavigate();

  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem('bgmMuted') === 'true';
  });

  // 최초 로그인 시 튜토리얼 체크
  useEffect(() => {
    const checkTutorial = async () => {
      try {
        const tutorialStatus = await authService.getTutorialStatus();
        if (tutorialStatus && !tutorialStatus.tutorialViewed) {
          setIsTutorialOpen(true);
        }
      } catch (error) {
        console.error("튜토리얼 상태 조회 실패:", error);
      }
    };

    checkTutorial();
  }, []);

  const handleLogoutConfirm = async () => {
    try {
      await authService.logout();
      sessionStorage.removeItem("access_token");
      sessionStorage.removeItem("refresh_token");
      setIsLogoutModalOpen(false);
      navigate("/");
    } catch (error) {
      console.error("로그아웃 실패:", error);
    }
  };

  const handleToggleMute = useCallback(() => {
    const newMuted = !isMuted;
    localStorage.setItem('bgmMuted', String(newMuted));
    if (newMuted) {
      pauseBgmWithMemory();
    } else {
      resumeBgmIfWasPlaying();
      switchToMainBgm();
    }
    setIsMuted(newMuted);
  }, [isMuted]);

  const openTutorial = () => setIsTutorialOpen(true);
  const closeTutorial = () => setIsTutorialOpen(false);

  return (
    <>
      <header className="flex justify-between items-end pb-[10px] border-b-2 border-[var(--color-red-dim)] mb-10" style={{ padding: '0 8px' }}>
        <div>
          <h1
            className="m-0 cursor-pointer select-none"
            onDoubleClick={openTutorial}
            style={{
              fontFamily: "'Orbitron', 'Noto Sans KR', sans-serif",
              fontSize: '2.5rem',
              fontWeight: 700,
              textShadow: '0 0 15px var(--color-red)',
              letterSpacing: '2px',
              color: 'var(--color-red)',
              marginBottom: '10px'
            }}
          >
            A601
          </h1>

          <div
            className="pb-4 -translate-y-2"
            style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: '0.9rem',
              opacity: 0.8,
              color: 'var(--color-red)',
              letterSpacing: '1px'
            }}
          >
            Bridge Tactical Terminal // Ver 2.4.1
          </div>
        </div>

        {/* 오른쪽 시스템 정보부 */}
        <div className="flex items-end gap-4 pb-4">
          <button
            onClick={handleToggleMute}
            className="text-[var(--color-red-dark)] hover:text-[var(--color-red)] transition-colors cursor-pointer bg-transparent border-none -translate-y-2"
            
          >
            <FontAwesomeIcon icon={isMuted ? faVolumeXmark : faVolumeOff} size="xl" />
          </button>
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="text-[var(--color-red-dark)] hover:text-[var(--color-red)] transition-colors cursor-pointer bg-transparent border-none -translate-y-2"
            title="로그아웃"
          >
            <FontAwesomeIcon icon={faArrowRightFromBracket} size="xl" />
          </button>
          <div className="text-right text-[var(--color-red-dark)] -translate-y-2" style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: '0.75rem' }}>
            <div>Core Temp: <span className="font-bold text-[var(--color-red)]">Optimal</span></div>
            <div>Hyperdrive: <span className="font-bold text-[var(--color-red-dark)]">Charging (89%)</span></div>
            <div>Active Users: <span className="font-bold text-[var(--color-red)]">1,245</span></div>
          </div>
        </div>
      </header>

      <TutorialModal isOpen={isTutorialOpen} onClose={closeTutorial} />
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleLogoutConfirm}
      />
    </>
  );
}
