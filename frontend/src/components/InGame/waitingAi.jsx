// src/components/InGame/waitingAi.jsx
import aiImg from '../../assets/ai_pulse.webp'

export default function WaitingAi({ onNext }) {
    const panelClass = `
        w-[700px] h-[500px]
        border border-[#ff0000]
        shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
        flex flex-col items-center justify-center
        relative
        overflow-hidden
    `

    const btnClass = `
        w-[260px] h-[60px]
        border border-[#ff0000]
        shadow-[inset_0_0_18px_6px_rgba(255,0,0,0.22)]
        text-white text-[18px] font-semibold
        transition-all
        hover:shadow-[0_0_18px_rgba(255,0,0,0.55)]
        hover:scale-105
        active:scale-95
    `

    return (
        <div className="flex flex-col items-center gap-6">
        <div className={panelClass}>
            <img src={aiImg} alt="AI" className="w-[700px] h-auto object-contain" />
        </div>

        <button className={btnClass} onClick={() => onNext?.()}>
            결과 보기
        </button>
        </div>
    )
}
