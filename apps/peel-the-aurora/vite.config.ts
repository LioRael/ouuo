import wgsl from '@vgpu/wgsl/loader-vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), wgsl()],
  server: { strictPort: true },
})
