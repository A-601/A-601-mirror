import { useEffect, useState } from "react";

export default function EditRoomModal({
  isOpen,
  onClose,
  onSubmit,
  currentTitle,
  initialMaxUsers = 6,
  initialIsPrivate = false,
  initialPin = "",
}) {
  const [roomCapacity, setRoomCapacity] = useState(6);
  const [isPrivate, setIsPrivate] = useState(false);
  const [pin, setPin] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const capacityOptions = [
    { value: 6, label: "6" },
    { value: 8, label: "8" },
  ];

  useEffect(() => {
    if (!isOpen) return;

    const max = Number(initialMaxUsers);
    setRoomCapacity([6, 8].includes(max) ? max : 6);
    setIsPrivate(Boolean(initialIsPrivate));
    setPin(initialIsPrivate ? String(initialPin ?? "") : "");

    setIsSubmitting(false);
    setError("");
  }, [isOpen, initialMaxUsers, initialIsPrivate, initialPin]);

  const handleClose = () => {
    setError("");
    setIsSubmitting(false);
    onClose?.();
  };

  const buildPayloadStrict = () => {
    const maxUsers = Number.parseInt(String(roomCapacity), 10);
    const privateFlag = Boolean(isPrivate);
    const pinStr = String(pin ?? "").trim();

    if (!Number.isInteger(maxUsers))
      throw new Error("방 정원(maxUsers)은 정수여야 합니다.");
    if (![6, 8].includes(maxUsers))
      throw new Error("방 정원(maxUsers)은 6 또는 8이어야 합니다.");

    if (privateFlag) {
      if (!pinStr)
        throw new Error("비공개방(isPrivate=true)일 때 pin은 필수입니다.");
      if (!/^\d{4}$/.test(pinStr))
        throw new Error("PIN은 숫자 4자리로 입력해주세요.");
      return { maxUsers, isPrivate: true, pin: pinStr };
    }

    return { maxUsers, isPrivate: false, pin: "" };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    let payload;
    try {
      payload = buildPayloadStrict();
    } catch (err) {
      setError(err?.message || "입력값이 올바르지 않습니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit?.(payload);
      handleClose();
    } catch (err) {
      setError(err?.message || "방 수정 실패");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <style>{`
        .a601-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0,0,0,0.78);
          backdrop-filter: blur(10px);
          padding: 24px;
        }

        .a601-terminal {
          width: min(500px, 100%);
          background: var(--color-panel-metal, #1a1010);
          border: 4px solid #331111;
          border-image: linear-gradient(to bottom right, #662222, #220505, #662222) 1;
          box-shadow: inset 0 0 50px rgba(0,0,0,0.8), 0 0 30px rgba(255,0,0,0.15);
          padding: 20px;
          position: relative;
        }

        .a601-terminal::before,
        .a601-terminal::after {
          content: '';
          position: absolute;
          width: 15px;
          height: 15px;
          background: #220505;
          border: 2px solid #552222;
          box-shadow: inset 2px 2px 5px rgba(0,0,0,0.8);
        }
        .a601-terminal::before { top: 10px; left: 10px; }
        .a601-terminal::after  { top: 10px; right: 10px; }

        .a601-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-bottom: 10px;
          border-bottom: 2px solid rgba(255,0,0,0.2);
          margin-bottom: 16px;
          gap: 16px;
        }

        .a601-title {
          margin: 0;
          font-size: 1.4rem;
          color: var(--color-neon-white, #fff0f0);
          text-shadow: 0 0 15px rgba(255,0,0,0.75);
          letter-spacing: 1px;
          font-family: "Orbitron","Noto Sans KR",sans-serif;
        }

        .a601-sub {
          font-size: 0.85rem;
          color: rgba(255,255,255,0.75);
        }

        .a601-mini-btn {
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          color: #fff;
          font-size: 0.9rem;
          cursor: pointer;
          border-bottom: 4px solid #000;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          white-space: nowrap;
        }
        .a601-mini-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }

        .a601-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .a601-row {
          display: grid;
          grid-template-columns: 140px 1fr;
          gap: 14px;
          align-items: center;
        }

        .a601-label {
          color: rgba(255,255,255,0.85);
          font-size: 1rem;
          letter-spacing: 0.3px;
        }

        .a601-readonly {
          height: 46px;
          display: flex;
          align-items: center;
          padding: 0 12px;
          background: rgba(10,5,5,0.88);
          border: 1px solid rgba(255,0,0,0.35);
          box-shadow: inset 0 0 18px rgba(0,0,0,0.6);
          color: rgba(255,255,255,0.9);
        }

        .a601-toggle-group {
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
        }

        .a601-chip {
          min-width: 140px;
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          border-bottom: 4px solid #000;
          color: rgba(255,255,255,0.9);
          cursor: pointer;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          text-align: center;
        }
        .a601-chip:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }
        .a601-chip.active {
          background: linear-gradient(to bottom, #550000, #220000);
          border-color: rgba(255,0,0,0.95);
          text-shadow: 0 0 5px rgba(255,0,0,0.65);
        }
        .a601-chip:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .a601-input {
          height: 46px;
          padding: 0 12px;
          background: rgba(10,5,5,0.88);
          border: 1px solid rgba(255,0,0,0.35);
          box-shadow: inset 0 0 18px rgba(0,0,0,0.6);
          color: rgba(255,255,255,0.9);
          outline: none;
        }
        .a601-input:focus {
          border-color: rgba(255,0,0,0.75);
          box-shadow: inset 0 0 18px rgba(0,0,0,0.6), 0 0 12px rgba(255,0,0,0.18);
        }

        .a601-error {
          color: rgba(255,107,107,0.95);
          text-align: center;
          font-size: 0.95rem;
        }

        .a601-actions {
          display: flex;
          justify-content: center;
          gap: 14px;
          margin-top: 6px;
        }

        .a601-phys-btn {
          width: 240px;
          padding: 10px 12px;
          background: linear-gradient(to bottom, #331111, #110505);
          border: 2px solid #552222;
          border-bottom: 4px solid #000;
          color: white;
          font-size: 1.05rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
          transition: 0.1s;
          user-select: none;
        }
        .a601-phys-btn:active {
          transform: translateY(4px);
          border-bottom-width: 2px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.5);
        }
        .a601-phys-btn.primary {
          background: linear-gradient(to bottom, #550000, #220000);
          border-color: rgba(255,0,0,0.95);
          text-shadow: 0 0 5px rgba(255,0,0,0.65);
        }
        .a601-phys-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .a601-phys-btn:disabled:active {
          transform: none;
          border-bottom-width: 4px;
          box-shadow: 0 5px 10px rgba(0,0,0,0.5);
        }

        @media (max-width: 780px) {
          .a601-row { grid-template-columns: 1fr; }
          .a601-actions { flex-direction: column; }
          .a601-phys-btn { width: 100%; }
          .a601-chip { flex: 1; min-width: 120px; }
        }
      `}</style>

      <div className="a601-modal-overlay" role="dialog" aria-modal="true">
        <div className="a601-terminal">
          <div className="a601-header">
            <div>
              <h2 className="a601-title">ROOM SETTINGS</h2>
            </div>
          </div>

          <form className="a601-form" onSubmit={handleSubmit}>
            <div className="a601-row">
              <div className="a601-label">방 이름</div>
              <div className="a601-readonly">{String(currentTitle ?? "")}</div>
            </div>

            <div className="a601-row">
              <div className="a601-label">방 인원</div>
              <div className="a601-toggle-group">
                {capacityOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`a601-chip ${roomCapacity === opt.value ? "active" : ""}`}
                    onClick={() => setRoomCapacity(opt.value)}
                    disabled={isSubmitting}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="a601-row">
              <div className="a601-label">잠금</div>
              <div className="a601-toggle-group">
                <button
                  type="button"
                  className={`a601-chip ${!isPrivate ? "active" : ""}`}
                  onClick={() => setIsPrivate(false)}
                  disabled={isSubmitting}
                >
                  공개
                </button>
                <button
                  type="button"
                  className={`a601-chip ${isPrivate ? "active" : ""}`}
                  onClick={() => setIsPrivate(true)}
                  disabled={isSubmitting}
                >
                  비공개
                </button>
              </div>
            </div>

            {isPrivate && (
              <div className="a601-row">
                <div className="a601-label">PIN</div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={pin}
                  placeholder="숫자 4자리"
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  className="a601-input"
                  disabled={isSubmitting}
                />
              </div>
            )}

            {!!error && <div className="a601-error">{error}</div>}

            <div className="a601-actions">
              <button
                type="button"
                className="a601-phys-btn"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                취소
              </button>

              <button
                type="submit"
                className="a601-phys-btn primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "수정중..." : "수정완료"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
