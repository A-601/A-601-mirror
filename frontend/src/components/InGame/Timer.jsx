// src/components/InGame/Timer.jsx
import { useEffect, useState } from 'react'

export default function Timer({ initialSeconds = 60, onExpire }) {
  const [sec, setSec] = useState(initialSeconds)

  useEffect(() => {
    setSec(initialSeconds)
  }, [initialSeconds])

  useEffect(() => {
    if (sec <= 0) {
      onExpire?.()
      return
    }
    const t = setTimeout(() => setSec((p) => p - 1), 1000)
    return () => clearTimeout(t)
  }, [sec, onExpire])

  const mm = String(Math.floor(sec / 60)).padStart(2, '0')
  const ss = String(sec % 60).padStart(2, '0')

  return (
    <div className="px-6 py-2 rounded-full border border-[#ff0000]/60 bg-[#0c0713]/60 backdrop-blur-sm text-white shadow-[0_0_18px_rgba(255,0,0,0.25)]">
      <span className="text-[22px] font-semibold tracking-wider">{mm}:{ss}</span>
    </div>
  )
}
