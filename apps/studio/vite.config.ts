import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  publicDir: false,
  resolve: { tsconfigPaths: true },
  plugins: [react(), tailwind()],
})
