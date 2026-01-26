import { useEffect, useMemo, useState } from 'react'
import alienWinVideo from '../assets/alienwin.mp4'

export default function NightResultContainer() {
  const [result, setResult] = useState(() => sessionStorage.getItem('result') || 'none')

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'result') setResult(e.newValue || 'none')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const message = useMemo(() => {
    if (result === 'alien') return '지난밤 외계인이 ~~를 잡아먹었습니다.'
    return '아무일도 벌어지지 않았습니다.'
  }, [result])

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className="
          relative
          w-[700px] h-[500px]
          border border-[#ff0000]
          shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
          overflow-hidden
          flex flex-col
          px-6 py-8
        "
      >
        {/* 영상 영역(위) */}
        {result === 'alien' && (
          <div className="relative z-0 w-full flex justify-center">
            <video
              src={alienWinVideo}
              className="w-[420px] max-h-[340px] object-contain"
              autoPlay
              playsInline
              muted
            />
          </div>
        )}

        {/* 텍스트 */}
        <div className="relative z-10 mt-auto text-center text-white text-[22px] font-semibold tracking-wide">
          {message}
        </div>
      </div>
    </div>
  )
}
