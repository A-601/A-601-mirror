import Header from './Header'
import Galaxy from './Galaxy'

export default function MainBackground({ children }) {
    return (
        <div className="fixed inset-0 bg-black overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 z-0 ">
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

        {/* Foreground */}
        <div className="relative z-10 w-full h-full flex items-center justify-center">
            <Header />
            {children}
        </div>
        </div>
    )
}
