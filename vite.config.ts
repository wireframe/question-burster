import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const serverHost = `127.0.0.1:${process.env.PORT ?? 3280}`

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5280,
    strictPort: true,
    proxy: {
      '/api': `http://${serverHost}`,
      '/ws': { target: `ws://${serverHost}`, ws: true },
    },
  },
})
