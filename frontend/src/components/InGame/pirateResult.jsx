// src/components/InGame/pirateResult.jsx
import { useEffect, useState } from 'react'
import { useAppStore } from '../../store'

import pirateResultMp4 from '../../assets/pirateResult.mp4'
import pirateResultStill from '../../assets/pirateResult_still.webp'

export default function PirateResult() {
  const [ended, setEnded] = useState(false)

  // ✅ PLAYER_DEATH(PIRATEKILL)에서 userId -> nickName 매핑 완료된 값
  const targetName = useAppStore((s) => s.pirateTargetName) || '누군가'

  useEffect(() => {
    setEnded(false)
  }, [])

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="relative z-10 !w-[907px] h-[601px] bg-[#0c0713e6] border border-[#ff0000] shadow-[inset_0_0_40px_15px_rgba(255,0,0,0.35)] flex flex-col items-center p-[35px]">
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

        <div className="!mt-3 flex flex-col gap-6 !px-8 text-white">
          <span className="text-[25px] font-semibold tracking-wide">
            밀항자가 <span className="text-[#ff0000] font-bold">{targetName}</span>에게 총을 쐈습니다.
          </span>
        </div>
      </div>
    </div>
  )
}
