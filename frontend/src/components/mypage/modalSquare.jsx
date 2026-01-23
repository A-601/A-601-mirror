import { useEffect, useMemo, useState } from "react";

export default function ModalSquare({ children }) {
    const BASE_W = 915;
    const BASE_H = 700;

    const [vw, setVw] = useState(window.innerWidth);
    const [vh, setVh] = useState(window.innerHeight);

    useEffect(() => {
        const onResize = () => {
        setVw(window.innerWidth);
        setVh(window.innerHeight);
        };
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    const scale = useMemo(() => {
        const maxW = vw * 0.95;
        const maxH = vh * 0.9;
        return Math.min(maxW / BASE_W, maxH / BASE_H, 1);
    }, [vw, vh]);

    return (
        <div
        className="absolute left-1/2 top-1/2"
        style={{
            transform: `translate(-50%, -50%) scale(${scale})`,
            width: BASE_W,
            height: BASE_H,
        }}
        >
        {/* 실제 ModalSquare */}
            <div
                className="
                w-full h-full
                bg-[#0c0713]
                border border-[#ff0000]
                rounded-[32px]
                shadow-[0_0_30px_rgba(255,0,0,0.6)]
                p-8 !pt-[40px]
                flex flex-col
                "
            >
                {children}
            </div>
        </div>
    );
}
