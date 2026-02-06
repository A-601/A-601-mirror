import userBg from '../../assets/LoginBackground.webp'

export default function LoginBackground({ children }) {
  return (
    <div
      className="h-screen bg-black overflow-y-auto"
      style={{
        width: '100vw',
        minHeight: '100vh',
        backgroundImage: `url(${userBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      <div
        className="relative z-20 flex w-full items-start justify-end"
        style={{
          minHeight: '900px',
          paddingTop: '120px',
          paddingRight: '50px',
          paddingBottom: '50px',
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