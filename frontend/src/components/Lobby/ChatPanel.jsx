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
    isDead = false,
    theme = "red",
  }) => {
    const [inputValue, setInputValue] = useState("");

    // ✅ (1) 메시지 리스트 컨테이너 ref
    const listRef = useRef(null);

    // ✅ (2) scrollIntoView 제거 → 리스트 영역만 scrollTop 제어
    const scrollToBottom = useCallback(() => {
      const el = listRef.current;
      if (!el) return;

      // ✅ 문서(body) 스크롤이 아니라, 메시지 리스트만 이동
      el.scrollTop = el.scrollHeight;
    }, []);

    // ✅ (4) messages 바뀔 때마다 하단 고정 (smooth 없음)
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
      // 전송 직후도 확실히 바닥 유지
      scrollToBottom();
    }, [inputValue, onSendMessage, disabled, scrollToBottom]);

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

    const isLockedAlive = disabled && !isDead;
    const isDisabledAny = disabled || isDead;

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
          "--scroll-track": "rgba(255,255,255,0.35)",
          "--scroll-thumb": "rgba(255,159,28,0.85)",
          "--scroll-thumb-hover": "rgba(255,111,0,0.95)",
          "--scroll-border": "rgba(255,255,255,0.55)",
        };
      }

      if (isNight) {
        return {
          "--panel-accent": "#a855f7",
          "--panel-accent-dim": "rgba(168,85,247,0.45)",
          "--panel-accent-soft": "rgba(76,29,149,0.22)",
          "--panel-accent-dark": "#6d28d9",
          "--panel-bg": "rgba(10, 6, 18, 0.88)",
          "--panel-bg-deep": "rgba(0,0,0,0.40)",
          "--panel-text": "#f5e9ff",
          "--panel-input-bg": "rgba(0,0,0,0.58)",
          "--panel-input-text": "#f5e9ff",
          "--scroll-track": "rgba(0,0,0,0.35)",
          "--scroll-thumb": "rgba(168,85,247,0.82)",
          "--scroll-thumb-hover": "rgba(192,132,252,0.95)",
          "--scroll-border": "rgba(245,233,255,0.20)",
        };
      }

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
        "--scroll-track": "var(--color-red-dim)",
        "--scroll-thumb": "var(--color-red)",
        "--scroll-thumb-hover": "#ff4444",
        "--scroll-border": "rgba(255,255,255,0.10)",
      };
    }, [isMorning, isNight]);

    const sendLabel = useMemo(() => {
      if (isDead) return "DEAD";
      if (disabled) return "X";
      return "SEND";
    }, [disabled, isDead]);

    const disabledBtnStyle = useMemo(() => {
      if (!isDisabledAny) return null;

      if (isDead) {
        return {
          background: isMorning
            ? "linear-gradient(to bottom, rgba(120,120,120,0.55), rgba(255,255,255,0.40))"
            : isNight
              ? "linear-gradient(to bottom, rgba(25,14,40,0.92), rgba(0,0,0,0.75))"
              : "linear-gradient(to bottom, rgba(35,0,0,0.92), rgba(0,0,0,0.80))",
          borderColor: isNight
            ? "rgba(168,85,247,0.22)"
            : isMorning
              ? "rgba(0,0,0,0.18)"
              : "rgba(255,0,0,0.22)",
          color: isMorning ? "rgba(0,0,0,0.55)" : "rgba(245,245,245,0.55)",
          boxShadow: "none",
          filter: "grayscale(0.35) brightness(0.85)",
        };
      }

      return {
        background: isMorning
          ? "linear-gradient(to bottom, rgba(200,200,200,0.35), rgba(255,255,255,0.55))"
          : isNight
            ? "linear-gradient(to bottom, rgba(35,18,55,0.85), rgba(0,0,0,0.65))"
            : "linear-gradient(to bottom, rgba(60,10,10,0.82), rgba(0,0,0,0.62))",
        borderColor: isNight
          ? "rgba(168,85,247,0.28)"
          : isMorning
            ? "rgba(0,0,0,0.20)"
            : "rgba(255,0,0,0.28)",
        color: isMorning ? "rgba(0,0,0,0.65)" : "rgba(245,245,245,0.70)",
        boxShadow: "none",
        filter: "brightness(0.92)",
      };
    }, [isDisabledAny, isDead, isMorning, isNight]);

    const disabledInputStyle = useMemo(() => {
      if (!isDisabledAny) return null;
      return {
        background: isMorning ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.35)",
        color: isMorning ? "rgba(0,0,0,0.55)" : "rgba(245,233,255,0.55)",
        border: "1px solid rgba(255,255,255,0.10)",
        boxShadow: "none",
      };
    }, [isDisabledAny, isMorning]);

    return (
      <div
        className={`font-ui chatpanel-root ${
          isMorning ? "theme-morning" : isNight ? "theme-night" : "theme-red"
        }`}
        style={{
          ...vars,

          width: "100%",
          minWidth: 0,

          flex: isOpen ? 1 : "0 0 auto",
          minHeight: 0,

          background: "var(--panel-bg)",
          border: isOpen ? "1px solid var(--panel-accent-dim)" : "none",
          boxShadow: isOpen
            ? "inset 0 0 22px var(--panel-accent-soft), 0 0 16px var(--panel-accent-soft)"
            : "none",
          display: isOpen ? "flex" : "none",
          flexDirection: "column",
          overflow: "hidden",
          transition: "opacity 0.25s ease",
          opacity: isOpen ? 1 : 0,
          fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "12px 14px 10px",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flex: "0 0 auto",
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

        {/* Divider */}
        <div
          style={{
            height: 2,
            margin: "0 12px",
            background:
              "linear-gradient(90deg, rgba(0,0,0,0), var(--panel-accent), rgba(0,0,0,0))",
            boxShadow: isNight
              ? "0 0 10px rgba(168,85,247,0.40), 0 0 24px rgba(76,29,149,0.28)"
              : "0 0 8px rgba(0,0,0,0.12), 0 0 20px var(--panel-accent-soft)",
            flex: "0 0 auto",
          }}
        />

        {/* Messages */}
        <div
          ref={listRef} // ✅ (3) ref 연결
          className="custom-scrollbar"
          style={{
            flex: "1 1 auto",
            minHeight: 0,
            overflowY: "auto",
            padding: 12,
            marginTop: 8,

            // ✅ 상위(문서)로 스크롤 체인 방지
            overscrollBehavior: "contain",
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
        </div>

        {/* Input */}
        <div
          style={{
            padding: 3,
            borderTop: "1px solid var(--panel-accent-dim)",
            display: "flex",
            gap: 8,
            opacity: isDisabledAny ? 0.78 : 1,
            background: "var(--panel-bg-deep)",
            flex: "0 0 auto",
          }}
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              if (isDisabledAny) return;
              setInputValue(e.target.value);
            }}
            onKeyDown={handleKeyPress}
            placeholder={
              isDead
                ? "You are dead."
                : disabled
                  ? "Chat is locked."
                  : "Type a message..."
            }
            disabled={isDisabledAny}
            style={{
              flex: 1,
              minWidth: 0,
              padding: "9px 10px",
              background: "var(--panel-input-bg)",
              border: "1px solid var(--panel-accent-dim)",
              color: "var(--panel-input-text)",
              fontSize: 13,
              outline: "none",
              cursor: isDisabledAny ? "not-allowed" : "text",
              boxShadow: isNight
                ? "inset 0 0 16px rgba(76,29,149,0.28)"
                : "inset 0 0 12px var(--panel-accent-soft)",
              fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
              ...(disabledInputStyle || {}),
            }}
          />

          <button
            type="button"
            onClick={handleSend}
            disabled={isDisabledAny}
            style={{
              padding: "6px 10px",
              background: isDisabledAny
                ? "rgba(255,255,255,0.10)"
                : isMorning
                  ? "linear-gradient(to bottom, var(--panel-accent-dark), rgba(255,255,255,0.85))"
                  : isNight
                    ? "linear-gradient(to bottom, rgba(109,40,217,0.95), rgba(10,6,18,0.85))"
                    : "linear-gradient(to bottom, var(--panel-accent-dark), rgba(0,0,0,0.85))",
              border: `2px solid var(--panel-accent)`,
              borderBottom: isDisabledAny
                ? "2px solid rgba(0,0,0,0.18)"
                : "4px solid rgba(0,0,0,0.28)",
              color: isMorning ? "#1b1b1b" : "var(--panel-text)",
              fontSize: 12,
              letterSpacing: "1.2px",
              fontWeight: 900,
              cursor: isDisabledAny ? "not-allowed" : "pointer",
              userSelect: "none",
              boxShadow: isDisabledAny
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
              ...(disabledBtnStyle || {}),
            }}
          >
            {sendLabel}
          </button>
        </div>
      </div>
    );
  },
);

ChatPanel.displayName = "ChatPanel";
export default ChatPanel;
