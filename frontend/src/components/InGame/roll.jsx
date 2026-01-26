// src/components/InGame/roll.jsx
import { useEffect, useMemo, useRef } from 'react'

const ROLE_MAP = {
  ALIEN: {
    name: '외계인',
    images: [
      new URL('../../assets/1.webp', import.meta.url).href,
      new URL('../../assets/2.webp', import.meta.url).href,
    ],
    win: '외계인의 수가 인간의 수와 같아지는 순간, 우주선은 외계인의 것이 된다.',
    ability: '매일 밤, 인간 1명을 은밀히 제거할 수 있다.',
  },
  HUMAN: {
    name: '연구원',
    images: [
      new URL('../../assets/3.webp', import.meta.url).href,
      new URL('../../assets/4.webp', import.meta.url).href,
      new URL('../../assets/5.webp', import.meta.url).href,
    ],
    win: '모든 외계인을 제거하고 살아남아 우주선을 지켜라.',
    ability: '특별한 능력은 없지만, 토론과 추리로 게임의 흐름을 바꿀 수 있다.',
  },
  PIRATE: {
    name: '밀항자',
    images: [new URL('../../assets/6.webp', import.meta.url).href],
    win: '모든 외계인이 제거되고, 자신이 생존해 있다면 승리한다.',
    ability: '낮 시간에만 단 한 번, 원하는 대상 1명을 즉시 처형할 수 있다.',
  },
  SYSTEM_ENGINEER: {
    name: '시스템 엔지니어',
    images: [new URL('../../assets/7.webp', import.meta.url).href],
    win: '인간 진영이 승리할 때까지 생존하라.',
    ability: '매일 밤, 선택한 연구원 1명의 방 보안을 강화해 외계인의 공격을 막는다.',
  },
  VIDEO_ENGINEER: {
    name: '영상 엔지니어',
    images: [new URL('../../assets/8.webp', import.meta.url).href],
    win: '외계인을 모두 밝혀내 인간 진영의 승리를 이끌어라.',
    ability: '매일 밤, 선택한 연구원 1명의 정체를 확인할 수 있다.',
  },
}

const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)]

export default function Roll({ roleType = 'HUMAN', onClose }) {
  const role = useMemo(() => ROLE_MAP[roleType], [roleType])
  if (!role) return null

  const chosenImageRef = useRef(null)
  const chosenRoleRef = useRef(null)

  if (chosenRoleRef.current !== roleType) {
    chosenRoleRef.current = roleType
    chosenImageRef.current = pickRandom(role.images)
  }

  const imageSrc = chosenImageRef.current

  useEffect(() => {
    if (!onClose) return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.()
      }}
    >
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/70" />

      {/* modal */}
      <div className="relative z-10 !w-[507px] h-[601px] bg-[#0c0713e6] border border-[#ff0000] shadow-[inset_0_0_40px_15px_rgba(255,0,0,0.35)] flex flex-col items-center p-[35px]">
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-4 right-4 w-[40px] h-[40px] rounded-full border border-[#ff0000]/60 text-white bg-[#0c0713]/70 backdrop-blur-sm
                    shadow-[0_0_18px_rgba(255,0,0,0.25)] hover:brightness-125 transition flex items-center justify-center"
        >
          ✕
        </button>

        {/* 역할 이름 */}
        <span className="!mt-8 text-white text-[40px] font-medium tracking-wider">{role.name}</span>

        {/* 이미지 */}
        <div className="!w-[180px] !h-[260px] flex items-center justify-center">
          <img src={imageSrc} alt={role.name} className="!w-full !h-full object-contain" />
        </div>

        {/* 설명 */}
        <div className="!mt-3 flex flex-col gap-6 !px-8 text-white">
          <div className="flex flex-col gap-2">
            <span className="text-[25px] font-semibold tracking-wide">[승리 조건]</span>
            <span className="text-[15px] leading-relaxed opacity-90">{role.win}</span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[25px] font-semibold tracking-wide">[능력]</span>
            <span className="text-[15px] leading-relaxed opacity-90">{role.ability}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
