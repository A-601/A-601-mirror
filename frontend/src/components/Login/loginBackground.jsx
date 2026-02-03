import userBg from '../../assets/LoginBackground.webp'

export default function LoginBackground({ children }) {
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
      <div
        className="relative z-20 flex h-full w-full items-start justify-end"
        style={{
          top: `120px`,
          right: `50px`,
          transform: `scale(0.8)`,
          transformOrigin: 'top right',
        }}
      >
        {/* 🔽 이 wrapper가 핵심 */}
        <div className="flex flex-col gap-12" style={{ minWidth: '430px' }}>
          {children}
        </div>
      </div>
    </div> 
  ); 
} 