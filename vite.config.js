import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  build: {
    target: 'es2020',
    rollupOptions: { output: { manualChunks: (id) => {
      // Vite 8 (Rolldown) only accepts manualChunks as a function.
      const chunks = {
        react: ['react', 'react-dom', 'scheduler'],
        three: ['three', '@react-three/fiber', '@react-three/drei'],
        motion: ['gsap', '@gsap/react', 'lenis'],
        ui: ['framer-motion']
      }
      const m = id.match(/node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/)
      if (!m) return
      const pkg = m[1].replace('\\', '/')
      for (const name in chunks) if (chunks[name].includes(pkg)) return name
    } } }
  }
})
