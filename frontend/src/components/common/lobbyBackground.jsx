import { useEffect, useMemo, useState } from 'react'
import Galaxy from './Galaxy'
import morningBg from '../../assets/morningBackground.webp'

const DESIGN_WIDTH = 1280
const DESIGN_HEIGHT = 750

export default function LobbyStageBackground({ stage = 'lobby', children }) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const updateScale = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      setScale(Math.min(w / DESIGN_WIDTH, h / DESIGN_HEIGHT))
    }
    updateScale()
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [])

  const isMorning = useMemo(() => stage === 'morning', [stage])

  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      {isMorning ? (
        <div
          className="absolute inset-0 z-0"
          style={{
            width: '100vw',
            height: '100vh',
            backgroundImage: `url(${morningBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        />
      ) : (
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
      )}

      <div className="absolute inset-0 z-10 flex items-center justify-center">
        <div
          style={{
            width: DESIGN_WIDTH,
            height: DESIGN_HEIGHT,
            transform: `scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <div className="relative w-full h-full">
            <div className="absolute top-0 left-0 w-full z-20" />
            <div className="absolute inset-0 z-10 pt-[80px]">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
