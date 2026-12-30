import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Only scan our own page. Other projects' .html files in this folder would pull in a second React.
  optimizeDeps: { entries: ['index.html'] },
})
