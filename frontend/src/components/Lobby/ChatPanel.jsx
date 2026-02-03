// src/components/Lobby/ChatPanel.jsx
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import ChatMessage from "./ChatMessage";

const ChatPanel = memo(
  ({
    messages = [],
    isOpen = true,
    onClose,
    onSendMessage,
    currentUserId,
    disabled = false,

    // ✅ 추가
    theme = "red",
  }) => {
    const [inputValue, setInputValue] = useState("");
    const messagesEndRef = useRef(null);

    const scrollToBottom = useCallback(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, []);

    useEffect(() => {
      scrollToBottom();
    }, [messages, scrollToBottom]);

    useEffect(() => {
      if (disabled) setInputValue("");
    }, [disabled]);

    const handleSend = useCallback(() => {
      if (disabled) return;
      const trimmedValue = inputValue.trim();
      if (!trimmedValue) return;

      onSendMessage?.(trimmedValue);
      setInputValue("");
    }, [inputValue, onSendMessage, disabled]);

    const handleKeyPress = useCallback(
      (e) => {
        if (disabled) return;
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          handleSend();
        }
      },
      [handleSend, disabled],
    );

    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    // ✅ 테마 토큰
    const vars = useMemo(() => {
      if (isMorning) {
        return {
          "--panel-accent": "#ff9f1c",
          "--panel-accent-dim": "rgba(255,159,28,0.55)",
          "--panel-accent-soft": "rgba(255,209,102,0.18)",
          "--panel-accent-dark": "#ff6f00",
          "--panel-bg": "rgba(255,255,255,0.80)",
          "--panel-bg-deep": "rgba(255,255,255,0.70)",
          "--panel-text": "#1b1b1b",
          "--panel-input-bg": "rgba(255,255,255,0.80)",
          "--panel-input-text": "#1b1b1b",
        };
      }

      if (isNight) {
        // 🌌 Night: deep purple horror
        return {
          "--panel-accent": "#a855f7", // neon violet
          "--panel-accent-dim": "rgba(168,85,247,0.45)",
          "--panel-accent-soft": "rgba(76,29,149,0.22)",
          "--panel-accent-dark": "#6d28d9",
          "--panel-bg": "rgba(10, 6, 18, 0.88)", // deep purple-black
          "--panel-bg-deep": "rgba(0,0,0,0.40)",
          "--panel-text": "#f5e9ff",
          "--panel-input-bg": "rgba(0,0,0,0.58)",
          "--panel-input-text": "#f5e9ff",
        };
      }

      // default: red
      return {
        "--panel-accent": "var(--color-red)",
        "--panel-accent-dim": "var(--color-red-dim)",
        "--panel-accent-soft": "rgba(255,0,0,0.10)",
        "--panel-accent-dark": "var(--color-red-dark)",
        "--panel-bg": "rgba(10, 5, 5, 0.85)",
        "--panel-bg-deep": "rgba(0,0,0,0.35)",
        "--panel-text": "#fff",
        "--panel-input-bg": "rgba(0, 0, 0, 0.55)",
        "--panel-input-text": "#fff",
      };
    }, [isMorning, isNight]);

    return (
      <div
        className="font-ui"
        style={{
          ...vars,

          width: isOpen ? 280 : 0,
          background: "var(--panel-bg)",
          border: isOpen ? "1px solid var(--panel-accent-dim)" : "none",
          boxShadow: isOpen
            ? "inset 0 0 22px var(--panel-accent-soft), 0 0 16px var(--panel-accent-soft)"
            : "none",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transition: "all 0.25s ease",
          opacity: isOpen ? 1 : 0,
          fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
        }}
      >
        {/* ===== Header ===== */}
        <div
          style={{
            padding: "12px 14px 10px",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              fontWeight: 900,
              letterSpacing: "1.6px",
              color: "var(--panel-accent)",
              textShadow: isNight
                ? "0 0 10px rgba(168,85,247,0.85), 0 0 22px rgba(76,29,149,0.55)"
                : "0 0 6px var(--panel-accent), 0 0 16px rgba(0,0,0,0.15)",
              fontSize: 14,
            }}
          >
            CHAT
          </div>
        </div>

        {/* ===== Divider ===== */}
        <div
          style={{
            height: 2,
            margin: "0 12px",
            background:
              "linear-gradient(90deg, rgba(0,0,0,0), var(--panel-accent), rgba(0,0,0,0))",
            boxShadow: isNight
              ? "0 0 10px rgba(168,85,247,0.40), 0 0 24px rgba(76,29,149,0.28)"
              : "0 0 8px rgba(0,0,0,0.12), 0 0 20px var(--panel-accent-soft)",
          }}
        />

        {/* ===== Messages ===== */}
        <div
          className="custom-scrollbar"
          style={{
            flex: 1,
            overflowY: "auto",
            padding: 12,
            marginTop: 8,
          }}
        >
          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              nickname={msg.nickname}
              message={msg.message}
              color={msg.color}
              isMe={msg.userId === currentUserId}
              theme={theme}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* ===== Input ===== */}
        <div
          style={{
            padding: 3,
            borderTop: "1px solid var(--panel-accent-dim)",
            display: "flex",
            gap: 8,
            opacity: disabled ? 0.75 : 1,
            background: "var(--panel-bg-deep)",
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              if (disabled) return;
              setInputValue(e.target.value);
            }}
            onKeyDown={handleKeyPress}
            placeholder={
              disabled ? "Spectators cannot chat." : "Type a message..."
            }
            disabled={disabled}
            style={{
              flex: 1,
              padding: "9px 10px",
              background: "var(--panel-input-bg)",
              border: "1px solid var(--panel-accent-dim)",
              color: "var(--panel-input-text)",
              fontSize: 13,
              outline: "none",
              cursor: disabled ? "not-allowed" : "text",
              boxShadow: isNight
                ? "inset 0 0 16px rgba(76,29,149,0.28)"
                : "inset 0 0 12px var(--panel-accent-soft)",
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
            }}
          />

          <button
            onClick={handleSend}
            disabled={disabled}
            style={{
              padding: "6px 2px",
              background: disabled
                ? "rgba(255,255,255,0.10)"
                : isMorning
                  ? "linear-gradient(to bottom, var(--panel-accent-dark), rgba(255,255,255,0.85))"
                  : isNight
                    ? "linear-gradient(to bottom, rgba(109,40,217,0.95), rgba(10,6,18,0.85))"
                    : "linear-gradient(to bottom, var(--panel-accent-dark), rgba(0,0,0,0.85))",
              border: `2px solid var(--panel-accent)`,
              borderBottom: disabled
                ? "2px solid rgba(0,0,0,0.18)"
                : "4px solid rgba(0,0,0,0.28)",
              color: isMorning ? "#1b1b1b" : "var(--panel-text)",
              fontSize: 12,
              letterSpacing: "1.2px",
              fontWeight: 900,
              cursor: disabled ? "not-allowed" : "pointer",
              userSelect: "none",
              boxShadow: disabled
                ? "none"
                : isNight
                  ? `
                    0 0 10px rgba(168,85,247,0.35),
                    0 0 22px rgba(76,29,149,0.28),
                    inset 0 0 14px rgba(76,29,149,0.30),
                    0 6px 14px rgba(0, 0, 0, 0.26)
                  `
                  : `
                    0 0 6px var(--panel-accent),
                    0 0 14px var(--panel-accent-soft),
                    inset 0 0 10px var(--panel-accent-soft),
                    0 6px 14px rgba(0, 0, 0, 0.18)
                  `,
              transition: "all 0.08s ease",
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
            }}
            onMouseDown={(e) => {
              if (disabled) return;
              e.currentTarget.style.transform = "translateY(2px)";
              e.currentTarget.style.boxShadow = isNight
                ? "0 0 8px rgba(168,85,247,0.25), inset 0 0 10px rgba(76,29,149,0.28)"
                : "0 0 4px var(--panel-accent), inset 0 0 6px var(--panel-accent-soft)";
            }}
            onMouseUp={(e) => {
              if (disabled) return;
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = disabled
                ? "none"
                : isNight
                  ? `
                    0 0 10px rgba(168,85,247,0.35),
                    0 0 22px rgba(76,29,149,0.28),
                    inset 0 0 14px rgba(76,29,149,0.30),
                    0 6px 14px rgba(0, 0, 0, 0.26)
                  `
                  : `
                    0 0 6px var(--panel-accent),
                    0 0 14px var(--panel-accent-soft),
                    inset 0 0 10px var(--panel-accent-soft),
                    0 6px 14px rgba(0, 0, 0, 0.18)
                  `;
            }}
          >
            {disabled ? "DEAD" : "SEND"}
          </button>
        </div>
      </div>
    );
  },
);

ChatPanel.displayName = "ChatPanel";
export default ChatPanel;
