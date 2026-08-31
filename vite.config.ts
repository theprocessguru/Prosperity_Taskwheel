import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Custom domain (app.taskwheel.com) is served at the site root.
// Local dev still works at http://127.0.0.1:5173/
export default defineConfig({
  plugins: [react()],
  base: '/',
})
