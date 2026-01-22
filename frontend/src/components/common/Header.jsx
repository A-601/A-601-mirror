// src/components/common/Header.jsx
import { useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import logoImg from "../../assets/logo.webp";
import closeImg from "../../assets/close.webp";
import openImg from "../../assets/open.webp";

import TutorialModal from "../modal/tutorialModal";

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();

    const [isHover, setIsHover] = useState(false);
    const [isTutorialOpen, setIsTutorialOpen] = useState(false);

    const rightIconSrc = useMemo(() => (isHover ? openImg : closeImg), [isHover]);

    const goMain = () => {
        if (location.pathname !== "/main") navigate("/main");
    };

    const goMyPage = () => {
        navigate("/mypage");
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
            {/* 왼쪽 버튼만 클릭 가능 */}
            <button
                type="button"
                onClick={goMain}
                onDoubleClick={openTutorial}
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

            {/* 오른쪽 버튼만 클릭 가능 */}
            <button
                type="button"
                onMouseEnter={() => setIsHover(true)}
                onMouseLeave={() => setIsHover(false)}
                onFocus={() => setIsHover(true)}
                onBlur={() => setIsHover(false)}
                onClick={goMyPage}
                className="select-none transition-transform active:scale-95 !pr-10 pointer-events-auto"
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
        </header>

        <TutorialModal isOpen={isTutorialOpen} onClose={closeTutorial} />
        </>
    );
}
