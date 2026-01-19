/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // 기본적으로 다크 모드 사용
  theme: {
    extend: {
      colors: {
        // E-236 우주선 테마 (Dark Sci-Fi)
        space: {
          950: '#020617', // Deep Space Black
          900: '#0f172a',
          800: '#1e293b',
        },
        neon: {
          cyan: '#06b6d4', // Hologram Blue
          alert: '#ef4444', // Danger Red
          success: '#10b981', // System Normal
        },
        mint: '#5eead4', // Mint 로그 색상
      },
      fontFamily: {
        mono: ['Menlo', 'Monaco', 'Consolas', 'monospace'], // 시스템 폰트
      },
      // React Bits 애니메이션 키프레임
      keyframes: {
        glitch: {
          "0%": { clipPath: "inset(40% 0 61% 0)" },
          "20%": { clipPath: "inset(92% 0 1% 0)" },
          "40%": { clipPath: "inset(43% 0 1% 0)" },
          "60%": { clipPath: "inset(25% 0 58% 0)" },
          "80%": { clipPath: "inset(54% 0 7% 0)" },
          "100%": { clipPath: "inset(58% 0 43% 0)" },
        },
        hyperspeed: {
          "0%": { transform: "translateZ(0) scale(1)" },
          "100%": { transform: "translateZ(200px) scale(0)" },
        }
      },
      animation: {
        glitch: "glitch 1s infinite linear alternate-reverse",
        hyperspeed: "hyperspeed 0.5s linear infinite",
      },
    },
  },
  plugins: [],
}