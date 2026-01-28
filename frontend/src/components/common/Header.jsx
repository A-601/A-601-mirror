// src/components/common/Header.jsx
import { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { LogoutOutlined } from '@ant-design/icons';

import logoImg from "../../assets/logo.webp";
import closeImg from "../../assets/close.webp";
import openImg from "../../assets/open.webp";

import TutorialModal from "../modal/tutorialModal";
import LogoutModal from "../modal/logoutModal";
import { authService } from "../../api/services/auth.service";

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();

    const [isHover, setIsHover] = useState(false);
    const [isTutorialOpen, setIsTutorialOpen] = useState(false);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const rightIconSrc = useMemo(() => (isHover ? openImg : closeImg), [isHover]);

    const goMain = () => {
        if (location.pathname !== "/main") navigate("/main");
    };

    const goMyPage = () => {
        navigate("/mypage");
    };

    const handleLogoutClick = () => {
        setIsLogoutModalOpen(true);
    };

    const handleLogoutConfirm = async () => {
        try {
            await authService.logout();
            sessionStorage.removeItem('access_token');
            sessionStorage.removeItem('refresh_token');
            setIsLogoutModalOpen(false);
            navigate('/login');
        } catch (error) {
            console.error('로그아웃 실패:', error);
            alert('로그아웃에 실패했습니다.');
        }
    };

    const handleLogoutClose = () => {
        setIsLogoutModalOpen(false);
    };

    const openTutorial = () => setIsTutorialOpen(true);
    const closeTutorial = () => setIsTutorialOpen(false);

    return (
        <>
        <header
            className="
            fixed top-0 left-0 right-0 z-50
            w-full
            pointer-events-none
            "
        >
            <div className="flex items-center justify-between px-6 !py-4 !pl-7">
            {/* 왼쪽 로고 버튼 */}
            <button
                type="button"
                onClick={goMain}
                // onDoubleClick={openTutorial}
                className="select-none pointer-events-auto !-ml-8"
                aria-label="Go to main"
                style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
            >
                <img
                src={logoImg}
                alt="logo"
                className="h-[80px] w-auto object-contain"
                draggable={false}
                />
            </button>

            {/* 오른쪽 버튼 그룹 */}
            <div className="flex items-center gap-2 pointer-events-auto">
                {/* 로그아웃 버튼 */}
                <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="
                        w-[60px] h-[60px] rounded-full
                        bg-[rgba(255,0,0,0.1)] border-2 border-[#ff0000]/30
                        hover:bg-[rgba(255,0,0,0.2)] hover:border-[#ff0000]/60
                        transition-all duration-300
                        flex items-center justify-center
                        active:scale-95
                    "
                    aria-label="Logout"
                >
                    <LogoutOutlined className="text-[24px] text-white/80 hover:text-white" />
                </button>

                {/* 마이페이지 버튼 */}
                <button
                    type="button"
                    onMouseEnter={() => setIsHover(true)}
                    onMouseLeave={() => setIsHover(false)}
                    onFocus={() => setIsHover(true)}
                    onBlur={() => setIsHover(false)}
                    onClick={goMyPage}
                    className="select-none transition-transform active:scale-95 !pr-10"
                    aria-label="Go to mypage"
                    style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
                >
                    <img
                    src={rightIconSrc}
                    alt={isHover ? "open" : "close"}
                    className="h-[100px] w-[100px] object-contain"
                    draggable={false}
                    />
                </button>
            </div>
            </div>
        </header>

        <TutorialModal isOpen={isTutorialOpen} onClose={closeTutorial} />
        <LogoutModal 
            isOpen={isLogoutModalOpen} 
            onClose={handleLogoutClose} 
            onConfirm={handleLogoutConfirm} 
        />
        </>
    );
}