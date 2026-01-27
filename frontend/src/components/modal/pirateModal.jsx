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

  const buttonStyle = `
    w-[160px] h-[48px] rounded-[10px]
    border border-[#ff1c1c]
    text-white text-[22px] font-bold
    bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.8)_0%,rgba(137,3,9,1)_2%,rgba(12,7,19,1)_100%)]
    shadow-[0_0_20px_rgba(255,0,0,0.4)]
    transition-all hover:scale-105 hover:brightness-125 active:scale-95
  `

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
      <div
        className="relative bg-[#0c0713e6] rounded-[20px] border border-[#ff0000]
                   shadow-[0px_0px_30px_rgba(83,7,14,0.6)]
                   p-[30px] flex flex-col items-center justify-center"
        style={{ width: '500px', height: '280px' }}
      >
        <button
          onClick={onClose}
          className="
            absolute top-2 right-6
            text-white/40 text-[40px]
            cursor-pointer
            transition-all duration-200
            hover:text-[#ff0000]
            hover:drop-shadow-[0_0_10px_rgba(255,0,0,0.8)]
            active:scale-90
          "
          aria-label="close"
        >
          ×
        </button>

        <div className="flex flex-col items-center justify-center flex-1">
          <p className="text-white text-[28px] font-black tracking-wide">정말 죽이시겠습니까??</p>
        </div>

        <div className="!mb-[40px]">
          <button onClick={handleConfirm} className={buttonStyle}>
            네
          </button>
        </div>
      </div>
    </div>
  )
}
