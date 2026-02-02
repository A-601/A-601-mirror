// src/components/Lobby/ChatMessage.jsx
import { memo, useMemo } from "react";

/**
 * Single chat message
 */
const ChatMessage = memo(
  ({ nickname, message, color, isMe = false, theme = "red" }) => {
    const safeNickname = String(nickname ?? "").trim() || "Unknown";
    const safeMessage = String(message ?? "");

    const isMorning = theme === "morning" || theme === "blue";
    const isNight = theme === "night" || theme === "purple";

    const t = useMemo(() => {
      if (isMorning) {
        return {
          accent: "#ff9f1c",
          dim: "rgba(255,159,28,0.55)",
          meBg: "rgba(255, 159, 28, 0.14)",
          meBorder: "rgba(255,159,28,0.40)",
          meGlow: "inset 0 0 10px rgba(255,159,28,0.10)",
          meProfileGlow: "0 0 10px rgba(255,159,28,0.22)",
          meProfileBorder: "1px solid rgba(255,159,28,0.55)",
          name: "rgba(35,35,35,0.65)",
          text: "#1b1b1b",
        };
      }

      if (isNight) {
        // 🌌 Night: deep purple horror
        return {
          accent: "#a855f7",
          dim: "rgba(168,85,247,0.45)",
          meBg: "rgba(168, 85, 247, 0.16)",
          meBorder: "rgba(168,85,247,0.40)",
          meGlow: "inset 0 0 14px rgba(76,29,149,0.26)",
          meProfileGlow: "0 0 14px rgba(168,85,247,0.30)",
          meProfileBorder: "1px solid rgba(168,85,247,0.55)",
          name: "rgba(245,233,255,0.62)",
          text: "#f5e9ff",
        };
      }

      // default: red
      return {
        accent: "var(--color-red)",
        dim: "var(--color-red-dim)",
        meBg: "rgba(255, 0, 0, 0.18)",
        meBorder: "var(--color-red-dim)",
        meGlow: "inset 0 0 10px rgba(255,0,0,0.10)",
        meProfileGlow: "0 0 10px rgba(255,0,0,0.35)",
        meProfileBorder: "1px solid rgba(255,0,0,0.55)",
        name: "rgba(255,255,255,0.55)",
        text: "#fff",
      };
    }, [isMorning, isNight]);

    const profileColor = useMemo(() => {
      const c = String(color ?? "").trim();
      if (c) return c;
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
              : isMorning
                ? "0 0 8px rgba(0,0,0,0.08)"
                : isNight
                  ? "0 0 10px rgba(168,85,247,0.12)"
                  : "0 0 8px rgba(255,255,255,0.08)",
            border: isMe
              ? t.meProfileBorder
              : isNight
                ? "1px solid rgba(168,85,247,0.18)"
                : "1px solid rgba(0,0,0,0.08)",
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
                color: t.name,
                fontSize: 12,
                letterSpacing: 0.2,
                fontWeight: 800,
              }}
            >
              {safeNickname}
            </span>
          </div>

          <p
            style={{
              color: t.text,
              fontSize: 13,
              margin: 0,
              wordBreak: "break-word",
              whiteSpace: "pre-wrap",
              lineHeight: 1.35,
              fontWeight: 700,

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
