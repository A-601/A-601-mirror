// src/components/InGame/pirateResult.jsx
import { useEffect, useMemo, useState } from 'react'

import pirateResultMp4 from '../../assets/pirateResult.mp4'
import pirateResultStill from '../../assets/pirateResult_still.webp'

export default function PirateResult() {
    const [ended, setEnded] = useState(false)

    const targetName = useMemo(() => {
        return sessionStorage.getItem('target') || '누군가'
    }, [])

    // 선택: 화면 뜰 때마다 ended 초기화 (stage 재진입 대비)
    useEffect(() => {
        setEnded(false)
    }, [])

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
        <div className="relative z-10 !w-[907px] h-[601px] bg-[#0c0713e6] border border-[#ff0000] shadow-[inset_0_0_40px_15px_rgba(255,0,0,0.35)] flex flex-col items-center p-[35px]">
            {/* 이미지/영상 */}
            <div className="!mt-[50px] !w-[907px] !h-[460px] flex items-center justify-center">
            {!ended ? (
                <video
                src={pirateResultMp4}
                className="!w-full !h-full object-contain"
                autoPlay
                playsInline
                muted
                loop={false}
                controls={false}
                preload="auto"
                onEnded={() => setEnded(true)}
                />
            ) : (
                <img
                src={pirateResultStill}
                alt="pirate result still"
                className="!w-full !h-full object-contain"
                />
            )}
            </div>

            {/* 설명 */}
            <div className="!mt-3 flex flex-col gap-6 !px-8 text-white">
            <span className="text-[25px] font-semibold tracking-wide">
                밀항자가 <span className="text-[#ff0000] font-bold">{targetName}</span>에게 총을 쐈습니다.
            </span>
            </div>
        </div>
        </div>
    )
}
