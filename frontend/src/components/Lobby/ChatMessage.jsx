// src/components/Lobby/ChatMessage.jsx
import { memo, useMemo } from "react";

/**
 * Single chat message
 */
const ChatMessage = memo(
  ({ nickname, message, color, isMe = false, theme = "red" }) => {
    const safeNickname = String(nickname ?? "").trim() || "Unknown";
    const safeMessage = String(message ?? "");

    const t = useMemo(() => {
      const isMorning = theme === "morning" || theme === "blue";
      return isMorning
        ? {
            accent: "#00a3ff",
            dim: "rgba(0,163,255,0.40)",
            meBg: "rgba(0, 163, 255, 0.18)",
            meBorder: "rgba(0,163,255,0.40)",
            meGlow: "inset 0 0 10px rgba(0,163,255,0.10)",
            meProfileGlow: "0 0 10px rgba(0,163,255,0.28)",
            meProfileBorder: "1px solid rgba(0,163,255,0.55)",
          }
        : {
            accent: "var(--color-red)",
            dim: "var(--color-red-dim)",
            meBg: "rgba(255, 0, 0, 0.18)",
            meBorder: "var(--color-red-dim)",
            meGlow: "inset 0 0 10px rgba(255,0,0,0.10)",
            meProfileGlow: "0 0 10px rgba(255,0,0,0.35)",
            meProfileBorder: "1px solid rgba(255,0,0,0.55)",
          };
    }, [theme]);

    const profileColor = useMemo(() => {
      const c = String(color ?? "").trim();
      if (c) return c;

      // ✅ 기본 프로필 컬러도 테마에 따라
      return t.accent;
    }, [color, t.accent]);

    return (
      <div
        className="font-ui"
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
          marginBottom: 8,
          flexDirection: isMe ? "row-reverse" : "row",
          fontFamily: '"Orbitron", "Noto Sans KR", sans-serif',
        }}
      >
        {/* Profile */}
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: "50%",
            background: profileColor,
            flexShrink: 0,
            boxShadow: isMe
              ? t.meProfileGlow
              : "0 0 8px rgba(255,255,255,0.08)",
            border: isMe
              ? t.meProfileBorder
              : "1px solid rgba(255,255,255,0.10)",
          }}
        />

        {/* Content */}
        <div style={{ flex: 1, textAlign: isMe ? "right" : "left" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              justifyContent: isMe ? "flex-end" : "flex-start",
              marginBottom: 2,
            }}
          >
            <span
              style={{
                color: "rgba(255,255,255,0.55)",
                fontSize: 12,
                letterSpacing: 0.2,
              }}
            >
              {safeNickname}
            </span>
          </div>

          <p
            style={{
              color: "#fff",
              fontSize: 13,
              margin: 0,
              wordBreak: "break-word",
              whiteSpace: "pre-wrap",
              lineHeight: 1.35,

              // ✅ isMe 말풍선만 테마 반영
              background: isMe ? t.meBg : "rgba(0,0,0,0.0)",
              border: isMe ? `1px solid ${t.meBorder}` : "none",
              boxShadow: isMe ? t.meGlow : "none",

              padding: isMe ? "6px 10px" : 0,
              borderRadius: isMe ? 10 : 0,
              display: "inline-block",
              maxWidth: "100%",
            }}
          >
            {safeMessage}
          </p>
        </div>
      </div>
    );
  },
);

ChatMessage.displayName = "ChatMessage";
export default ChatMessage;
