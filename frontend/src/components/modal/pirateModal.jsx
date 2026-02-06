// src/components/modal/pirateModal.jsx
import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { gameService } from "../../api/services/game.service";
import { useRoomStore } from "../../store";

export default function PirateModal({ isOpen, onClose, targetUserId, onKillSuccess }) {
  if (!isOpen) return null;

  const { roomId: roomIdFromUrl } = useParams();
  const roomIdFromStore = useRoomStore((s) => s.roomId);

  const roomId = useMemo(() => {
    return String(roomIdFromUrl || roomIdFromStore || "").trim();
  }, [roomIdFromUrl, roomIdFromStore]);

  /* =========================
   * Morning Theme Button
   * ========================= */
  const buttonStyle = `
    w-[180px] h-[52px]
    -mt-[8px]
    rounded-[10px]
    border-2 border-[rgba(255,159,28,0.6)]
    font-[Orbitron]
    text-[22px] font-extrabold
    text-[#1b1b1b]

    bg-[linear-gradient(to_bottom,rgba(255,209,102,0.85),rgba(255,255,255,0.95))]
    shadow-[0_8px_16px_rgba(0,0,0,0.15),0_0_18px_rgba(255,159,28,0.25)]

    transition-all
    hover:scale-105 hover:brightness-110
    active:scale-95 active:translate-y-[2px]
  `;

  const handleConfirm = () => {
    const tid = String(targetUserId || "").trim();

    if (!roomId || !tid) {
      console.warn("[PirateModal] missing ids", { roomId, targetUserId: tid });
      return;
    }

    const ok = gameService.pirateKill(roomId, tid);
    if (!ok) return;

    onKillSuccess?.(); // 처형 성공 콜백
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div
        className="
          relative
          flex flex-col items-center justify-center
          p-[32px]
          rounded-[16px]

          bg-[rgba(255,255,255,0.85)]
          border-[3px] border-[rgba(255,159,28,0.45)]

          shadow-[0_18px_40px_rgba(0,0,0,0.15),0_0_26px_rgba(255,159,28,0.2)]
          backdrop-blur-md
        "
        style={{ width: "450px", height: "260px" }}
      >
        {/* Close */}
        <button
          onClick={onClose}
          aria-label="close"
          className="
            absolute top-3 right-5
            font-[Orbitron]
            text-[36px]
            text-[rgba(40,40,40,0.55)]
            transition-all
            hover:text-[#ff9f1c]
            hover:drop-shadow-[0_0_10px_rgba(255,159,28,0.8)]
            active:scale-90
          "
        >
          ×
        </button>

        {/* Message */}
        <div className="flex flex-col items-center justify-center flex-1">
          <p
              className="
                font-[Orbitron]
                text-[25px]
                font-extrabold
                tracking-wide
                text-[#1b1b1b]
                text-center
                drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]
              "
            >
              정말 제거하시겠습니까?
              <br />
              <span className="text-[20px] font-medium opacity-80">
                처형은 단 한번 가능합니다. 
              </span>
            </p>
        </div>

        {/* Action */}
        <div className="mb-[30px]">
          <button onClick={handleConfirm} className={buttonStyle}>
            CONFIRM
          </button>
        </div>
      </div>
    </div>
  );
}
