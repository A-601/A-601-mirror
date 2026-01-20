import userBg from '../../assets/LoginBackground.gif'

export default function LoginBackground({ children }) {
    return (
        <div
            className="fixed inset-0 overflow-hidden bg-black"
            style={{
                width: '100vw',
                height: '100vh',
                backgroundImage: `url(${userBg})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
            }}
            >
            {/* 배경 위 */}
            <div className="relative z-20 flex h-full w-full items-start justify-end p-4 pt-30 pr-20">
                <div
                    style={{
                    transform: 'scale(0.8)',    
                    transformOrigin: 'top right',
                    }}
                >{children}
                </div>
            </div>
        </div>
    )
}
