import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves at https://theprocessguru.github.io/Prosperity_Taskwheel/
// Local dev still works at http://127.0.0.1:5173/
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_PAGES === 'true' ? '/Prosperity_Taskwheel/' : '/',
})
