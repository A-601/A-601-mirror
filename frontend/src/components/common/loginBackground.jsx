import userBg from '../../assets/LoginBackground.webp'

export default function LoginBackground({children,}) {
    return (
        <div
        className="fixed inset-0 bg-black"
        style={{
            width: '100vw',
            height: '100vh',
            backgroundImage: `url(${userBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
        }}
        >
        {/* 배경 위 컨텐츠: 특정 위치 고정 */}
        <div
            className="relative z-20 flex h-full w-full items-start justify-end"
            style={{
            top: `120px`,
            right: `50px`,
            transform: `scale(0.8)`,
            transformOrigin: 'top right',
            maxWidth: 'calc(100vw - 24px)',
            }}
        >
            {children}
        </div>
        </div>
    )
}
