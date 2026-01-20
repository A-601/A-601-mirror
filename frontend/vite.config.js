import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), 
  ],
  plugins: [react()],
  define: {
    // This polyfills 'global' to 'window' for libraries that expect it
    global: 'window',
  },
})
