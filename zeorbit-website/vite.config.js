import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { spaPublicShells } from './vite.spa-shells.js'

const apiTarget = process.env.SEO_API_URL || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react(), tailwindcss(), spaPublicShells()],
  server: {
    port: 5180,
    strictPort: true,
    host: '127.0.0.1',
    proxy: {
      // Point at the SEO Tool FastAPI backend
      '/api': apiTarget,
      '/p/': {
        target: apiTarget,
      },
      '/ops-api': {
        target: process.env.LEADS_API_URL || 'http://127.0.0.1:5181',
        rewrite: (path) => path.replace(/^\/ops-api/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
