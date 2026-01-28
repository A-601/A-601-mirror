// src/components/InGame/waitingAi.jsx
import aiImg from '../../assets/ai_pulse.webp'

export default function WaitingAi() {
    const panelClass = `
        w-[700px] h-[500px]
        border border-[#ff0000]
        shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
        flex flex-col items-center justify-center
        gap-6
        relative
        overflow-hidden
    `

    return (
        <div className="flex flex-col items-center gap-6">
            <div className={panelClass}>
                <img 
                    src={aiImg} 
                    alt="AI Analyzing" 
                    className="w-[420px] h-auto object-contain" 
                />
                
                <div className="text-white text-[24px] font-semibold tracking-wide animate-pulse">
                    AI 판결을 기다리는 중...
                </div>
            </div>
        </div>
    )
}