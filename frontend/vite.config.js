import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
  plugins: [react()],
  define: {
    // This polyfills 'global' to 'window' for libraries that expect it
    global: 'window',
  },
})
