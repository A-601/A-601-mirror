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

    // ✅ 테마 토큰
    const vars = useMemo(() => {
      const isMorning = theme === "morning" || theme === "blue";
      if (isMorning) {
        return {
          "--panel-accent": "#00a3ff",
          "--panel-accent-dim": "rgba(0,163,255,0.40)",
          "--panel-accent-soft": "rgba(0,163,255,0.12)",
          "--panel-accent-dark": "#0070b8",
        };
      }
      return {
        "--panel-accent": "var(--color-red)",
        "--panel-accent-dim": "var(--color-red-dim)",
        "--panel-accent-soft": "rgba(255,0,0,0.10)",
        "--panel-accent-dark": "var(--color-red-dark)",
      };
    }, [theme]);

    return (
      <div
        className="font-ui"
        style={{
          ...vars, // ✅ CSS 변수 주입 (Morning에서만 파랑)

          width: isOpen ? 280 : 0,
          background: "rgba(10, 5, 5, 0.85)",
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
              fontWeight: 800,
              letterSpacing: "1.6px",
              color: "var(--panel-accent)",
              textShadow:
                "0 0 6px var(--panel-accent), 0 0 16px rgba(0,0,0,0.35)",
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
            boxShadow:
              "0 0 8px rgba(0,0,0,0.25), 0 0 20px var(--panel-accent-soft)",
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
            background: "rgba(0,0,0,0.35)",
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              if (disabled) return;
              setInputValue(e.target.value);
            }}
            onKeyPress={handleKeyPress}
            placeholder={
              disabled ? "Spectators cannot chat." : "Type a message..."
            }
            disabled={disabled}
            style={{
              flex: 1,
              padding: "9px 10px",
              background: "rgba(0, 0, 0, 0.55)",
              border: "1px solid var(--panel-accent-dim)",
              color: "#fff",
              fontSize: 13,
              outline: "none",
              cursor: disabled ? "not-allowed" : "text",
              boxShadow: "inset 0 0 12px var(--panel-accent-soft)",
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
            }}
          />

          <button
            onClick={handleSend}
            disabled={disabled}
            style={{
              padding: "6px 2px",
              background: disabled
                ? "rgba(0, 163, 255, 0.18)"
                : "linear-gradient(to bottom, var(--panel-accent-dark), rgba(0,10,18,0.95))",
              border: `2px solid var(--panel-accent)`,
              borderBottom: disabled
                ? "2px solid rgba(0,0,0,0.6)"
                : "4px solid rgba(0,0,0,0.9)",
              color: "#fff",
              fontSize: 12,
              letterSpacing: "1.2px",
              cursor: disabled ? "not-allowed" : "pointer",
              userSelect: "none",
              boxShadow: disabled
                ? "none"
                : `
                  0 0 6px var(--panel-accent),
                  0 0 14px var(--panel-accent-soft),
                  inset 0 0 10px var(--panel-accent-soft),
                  0 6px 14px rgba(0, 0, 0, 0.6)
                `,
              transition: "all 0.08s ease",
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
            }}
            onMouseDown={(e) => {
              if (disabled) return;
              e.currentTarget.style.transform = "translateY(2px)";
              e.currentTarget.style.boxShadow =
                "0 0 4px var(--panel-accent), inset 0 0 6px var(--panel-accent-soft)";
            }}
            onMouseUp={(e) => {
              if (disabled) return;
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = `
                0 0 6px var(--panel-accent),
                0 0 14px var(--panel-accent-soft),
                inset 0 0 10px var(--panel-accent-soft),
                0 6px 14px rgba(0, 0, 0, 0.6)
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
