// src/components/InGame/Timer.jsx
import { useEffect, useRef, useState } from 'react'

export default function Timer({ initialSeconds = 60, onExpire }) {
  const [sec, setSec] = useState(initialSeconds)
  const expiredRef = useRef(false)
  const intervalRef = useRef(null)

  // ✅ initialSeconds가 변경되면 타이머 리셋
  useEffect(() => {
    // 기존 interval 정리
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    // 초기값 설정 (state 초기화)
    setSec(initialSeconds)
    expiredRef.current = false

    // 1초마다 감소
    intervalRef.current = setInterval(() => {
      setSec((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [initialSeconds])

  // ✅ 0초 도달 시 onExpire 1회 호출
  useEffect(() => {
    if (sec <= 0 && !expiredRef.current) {
      expiredRef.current = true
      // console.log('⏰ [Timer] 시간 만료! onExpire 호출')
      onExpire?.()
    }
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