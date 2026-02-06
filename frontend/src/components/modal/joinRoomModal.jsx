// src/components/modal/joinRoomModal.jsx
import { CloseOutlined } from "@ant-design/icons";
import { useEffect, useState } from "react";

export default function JoinRoomModal({
  isOpen,
  onClose,
  onSubmit,
  roomTitle,
}) {
  const [pin, setPin] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setPin("");
  }, [isOpen]);

  if (!isOpen) return null;

  const handleJoin = (e) => {
    e.preventDefault();
    onSubmit?.({ pin: String(pin ?? "").trim() });
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700&family=Share+Tech+Mono&display=swap');

        :root {
          --red: #ff0000;
          --red-dim: rgba(255,0,0,0.25);
          --bg-dark: #0a0505;
          --panel: #1a1010;
        }

        .a601-overlay {
          position: fixed;
          inset: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(10,5,5,0.7);
          backdrop-filter: blur(6px);
        }

        .a601-panel {
          width: 551px;
          max-width: calc(100vw - 40px);
          min-height: 416px;
          background: var(--panel);
          border: 4px solid #331111;
          box-shadow:
            inset 0 0 40px rgba(0,0,0,0.8),
            0 0 25px rgba(255,0,0,0.15);
          padding: 40px;
          position: relative;
        }

        .a601-close {
          position: absolute;
          top: 14px;
          right: 18px;
          font-size: 26px;
          color: rgba(255,255,255,0.4);
          background: none;
          border: none;
          cursor: pointer;
        }
        .a601-close:hover {
          color: #fff;
        }

        .a601-form {
          display: flex;
          flex-direction: column;
          gap: 24px;
          margin-top: 70px;
        }

        /* 방 제목 */
        .a601-title-box {
          width: 440px;
          height: 65px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          padding: 0 20px;
          background: rgba(20,0,0,0.6);
          border: 1px solid var(--red);
          box-shadow: inset 0 0 25px var(--red-dim);
          border-radius: 0; /* ✅ round 제거 */
        }

        .a601-title {
          font-family: 'Orbitron', sans-serif;
          font-size: 18px;
          color: #fff;
          letter-spacing: 1px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* PIN INPUT */
        .a601-input {
          width: 440px;
          height: 65px;
          margin: 0 auto;
          background: rgba(20,0,0,0.6);
          border: 1px solid var(--red);
          box-shadow: inset 0 0 25px var(--red-dim);
          color: #fff;
          font-size: 20px;
          padding: 0 20px;
          font-family: 'Share Tech Mono', monospace;
          letter-spacing: 2px;
          outline: none;
          border-radius: 0; /* ✅ round 제거 */
        }

        .a601-input::placeholder {
          color: rgba(255,255,255,0.35);
        }

        .a601-input:focus {
          box-shadow:
            inset 0 0 30px rgba(255,0,0,0.35),
            0 0 18px rgba(255,0,0,0.35);
        }

        /* 버튼 */
        .a601-actions {
          display: flex;
          justify-content: center;
          margin-top: 10px;
        }

        .a601-btn {
          width: 200px;
          height: 60px;
          background: transparent;
          border: 2px solid var(--red);
          color: #fff;
          font-family: 'Orbitron', sans-serif;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: 1px;
          cursor: pointer;
          border-radius: 0; /* ✅ round 제거 */
          position: relative;
          overflow: hidden;
          box-shadow: 0 0 18px rgba(255,0,0,0.25);
          transition: all 0.15s ease;
        }

        .a601-btn:hover {
          background: var(--red-dim);
          box-shadow: 0 0 26px rgba(255,0,0,0.45);
          transform: scale(1.02);
        }

        .a601-btn:active {
          transform: scale(0.98);
        }
      `}</style>

      <div className="a601-overlay">
        <div className="a601-panel">
          <button className="a601-close" onClick={onClose}>
            <CloseOutlined />
          </button>

          <form onSubmit={handleJoin} className="a601-form">
            <div className="a601-title-box">
              <span className="a601-title">{String(roomTitle ?? "")}</span>
            </div>

            <input
              type="password"
              className="a601-input"
              placeholder="PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />

            <div className="a601-actions">
              <button type="submit" className="a601-btn">
                승선하기
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
