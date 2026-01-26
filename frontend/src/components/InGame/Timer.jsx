// src/components/InGame/Timer.jsx
import { useEffect, useRef, useState } from 'react'

export default function Timer({ initialSeconds = 60, onExpire }) {
  const [sec, setSec] = useState(initialSeconds)
  const expiredRef = useRef(false)

  useEffect(() => {
    setSec(initialSeconds)
    expiredRef.current = false 
  }, [initialSeconds])

  useEffect(() => {
    if (sec <= 0) {
      //  만료 콜백 1회 보장
      if (!expiredRef.current) {
        expiredRef.current = true
        onExpire?.()
      }
      return
    }
    const t = setTimeout(() => setSec((p) => p - 1), 1000)
    return () => clearTimeout(t)
  }, [sec, onExpire])

  const mm = String(Math.floor(sec / 60)).padStart(2, '0')
  const ss = String(sec % 60).padStart(2, '0')

  return (
    <div
      className="
        w-[150px] h-[50px]
        flex items-center justify-center
        rounded-full
        border border-[#ff0000]/60
        bg-[#0c0713]/60 backdrop-blur-sm
        text-white
        shadow-[0_0_18px_rgba(255,0,0,0.25)]
      "
    >
      <span className="text-[30px] font-semibold tracking-wider">
        {mm}:{ss}
      </span>
    </div>
  )
}
