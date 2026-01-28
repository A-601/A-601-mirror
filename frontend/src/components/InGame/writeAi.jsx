// src/components/InGame/WriteAi.jsx
import { useEffect, useState } from 'react'
import aiImg from '../../assets/ai_pulse.webp'

export default function WriteAi() {
    const [text, setText] = useState('')

    // 타이머 만료 시 AiContainer가 읽을 수 있도록 계속 저장
    useEffect(() => {
        sessionStorage.setItem('writeText', text)
    }, [text])


    const panelClass = `
        w-[700px] h-[400px]
        border border-[#ff0000]
        shadow-[inset_0_0_25px_10px_rgba(255,0,0,0.25)]
        flex items-center justify-center
    `

    return (
        <div className="flex flex-col items-center gap-6">
        <div className={panelClass}>
            <img src={aiImg} alt="AI" className="w-[700px] h-auto object-contain" />
        </div>

        <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="변론 내용을 입력하세요..."
            className="
            w-[700px] h-[150px]
            border border-[#ff0000]
            shadow-[inset_0_0_18px_6px_rgba(255,0,0,0.2)]
            text-white text-[16px]
            p-4
            outline-none
            resize-none
            placeholder:text-white/30
            focus:shadow-[0_0_18px_rgba(255,0,0,0.55)]
            "
        />
        </div>
    )
}
