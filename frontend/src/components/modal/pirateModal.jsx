// src/components/modal/pirateModal.jsx
import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useRoomStore } from '../../store'
import { gameService } from '../../api/services/game.service'

export default function PirateModal({ isOpen, onClose, targetUserId }) {
  if (!isOpen) return null

  const { roomId: roomIdFromUrl } = useParams()
  const roomIdFromStore = useRoomStore((s) => s.roomId)

  const roomId = useMemo(() => {
    return String(roomIdFromUrl || roomIdFromStore || '').trim()
  }, [roomIdFromUrl, roomIdFromStore])

  const handleConfirm = () => {
    const tid = String(targetUserId || '').trim()

    if (!roomId || !tid) {
      console.warn('[PirateModal] missing ids', { roomId, targetUserId: tid })
      return
    }

    const ok = gameService.pirateKill(roomId, tid)
    if (!ok) return

    onClose?.()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&display=swap');

        @keyframes pulse-red {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }

        .pirate-modal-header {
          font-size: 0.75rem;
          letter-spacing: 4px;
          color: #ff3333;
          animation: pulse-red 2s infinite;
        }
      `}</style>

      <div
        style={{
          position: 'relative',
          width: '450px',
          padding: '40px 50px',
          background: 'rgba(10, 0, 0, 0.95)',
          borderLeft: '3px solid #ff3333',
          borderRight: '3px solid #ff3333',
          boxShadow: '0 0 40px rgba(255, 0, 0, 0.3)',
          textAlign: 'center',
        }}
      >
        {/* 상단 모서리 장식 */}
        <div style={{
          position: 'absolute',
          width: '30px',
          height: '12px',
          borderTop: '2px solid #ff3333',
          borderLeft: '2px solid #ff3333',
          top: 0,
          left: 0,
        }} />
        <div style={{
          position: 'absolute',
          width: '30px',
          height: '12px',
          borderTop: '2px solid #ff3333',
          borderRight: '2px solid #ff3333',
          top: 0,
          right: 0,
        }} />

        {/* 하단 모서리 장식 */}
        <div style={{
          position: 'absolute',
          width: '30px',
          height: '12px',
          borderBottom: '2px solid #ff3333',
          borderLeft: '2px solid #ff3333',
          bottom: 0,
          left: 0,
        }} />
        <div style={{
          position: 'absolute',
          width: '30px',
          height: '12px',
          borderBottom: '2px solid #ff3333',
          borderRight: '2px solid #ff3333',
          bottom: 0,
          right: 0,
        }} />

        {/* 닫기 버튼 */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '10px',
            right: '15px',
            background: 'none',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.4)',
            fontSize: '28px',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
          onMouseEnter={(e) => {
            e.target.style.color = '#ff3333'
            e.target.style.textShadow = '0 0 10px rgba(255, 0, 0, 0.8)'
          }}
          onMouseLeave={(e) => {
            e.target.style.color = 'rgba(255, 255, 255, 0.4)'
            e.target.style.textShadow = 'none'
          }}
          aria-label="close"
        >
          ×
        </button>

        {/* 상태 헤더 */}
        <div className="pirate-modal-header" style={{ marginBottom: '20px' }}>
          WEAPON SYSTEM: ARMED
        </div>

        {/* 메인 텍스트 */}
        <p style={{
          color: '#ff3333',
          fontSize: '1.5rem',
          fontWeight: 'bold',
          fontFamily: "'Orbitron', 'Malgun Gothic', sans-serif",
          letterSpacing: '2px',
          textShadow: '0 0 15px rgba(255, 0, 0, 0.5)',
          marginBottom: '30px',
        }}>
          죽이시겠습니까?
        </p>

        {/* 하단 장식선 */}
        <div style={{
          width: '100%',
          height: '1px',
          background: 'linear-gradient(90deg, transparent, #ff3333, transparent)',
          marginBottom: '25px',
          opacity: 0.5,
        }} />

        {/* 확인 버튼 */}
        <button
          onClick={handleConfirm}
          style={{
            width: '140px',
            height: '44px',
            background: 'transparent',
            border: '2px solid #ff3333',
            color: '#ff3333',
            fontSize: '1rem',
            fontWeight: 'bold',
            fontFamily: "'Orbitron', sans-serif",
            letterSpacing: '3px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: '0 0 15px rgba(255, 0, 0, 0.3)',
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(255, 51, 51, 0.2)'
            e.target.style.boxShadow = '0 0 25px rgba(255, 0, 0, 0.5)'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'transparent'
            e.target.style.boxShadow = '0 0 15px rgba(255, 0, 0, 0.3)'
          }}
          
        >
          YES
        </button>
      </div>
    </div>
  )
}
