import { defineConfig } from 'vite'

export { createServer } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1', port: 5173, strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${Number(process.env.KARVAL_API_PORT ?? 4100)}` },
  },
})
