import { useEffect, useState } from 'react'
import Header from './Header'
import Galaxy from './Galaxy'

const DESIGN_WIDTH = 1280
const DESIGN_HEIGHT = 750

export default function MainBackground({ children }) {
    const [scale, setScale] = useState(1)

    useEffect(() => {
        const updateScale = () => {
        const w = window.innerWidth
        const h = window.innerHeight
        const scaleW = w / DESIGN_WIDTH
        const scaleH = h / DESIGN_HEIGHT
        setScale(Math.min(scaleW, scaleH))
        }

        updateScale()
        window.addEventListener('resize', updateScale)
        return () => window.removeEventListener('resize', updateScale)
    }, [])

    return (
        <div className="fixed inset-0 bg-black overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 z-0">
            <Galaxy
            mouseRepulsion
            mouseInteraction
            density={1}
            glowIntensity={0.3}
            saturation={0}
            hueShift={140}
            twinkleIntensity={0.3}
            rotationSpeed={0.1}
            repulsionStrength={0.1}
            autoCenterRepulsion={0}
            starSpeed={0.5}
            speed={1}
            />
        </div>

        {/* Scaled Foreground */}
        <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div
            style={{
                width: DESIGN_WIDTH,
                height: DESIGN_HEIGHT,
                transform: `scale(${scale})`,
                transformOrigin: 'center center',
            }}
            >
            {/* 이 안에서 좌표 고정 */}
            <div className="relative w-full h-full">
                {/* Header: 고정 */}
                <div className="absolute top-0 left-0 w-full z-20">
                <Header />
                </div>

                {/* Content: 고정 (헤더 높이만큼 패딩/오프셋 주기) */}
                <div className="absolute inset-0 z-10 pt-[80px]">
                {children}
                </div>
            </div>
            </div>
        </div>
        </div>
    )
}
