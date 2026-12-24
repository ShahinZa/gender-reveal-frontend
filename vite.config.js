import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'framer-motion',
      'canvas-confetti',
      'socket.io-client',
      'qrcode.react',
    ],
  },
  server: {
    port: 3000,
    open: false
  },
  build: {
    outDir: 'build',
    target: ['es2020', 'safari14']
  }
})
