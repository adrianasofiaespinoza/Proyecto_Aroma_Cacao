import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

// Las pruebas E2E usan su propio backend (playwright.config.ts)
declare const process: { env: Record<string, string | undefined> }
const API = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8000'
const API_ROUTES = [
  '/auth', '/products', '/movements', '/users', '/alerts', '/categories', '/units',
  '/machines', '/loans', '/workers', '/suppliers', '/lots', '/public', '/health', '/settings', '/imports', '/exports', '/system',
]

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: Object.fromEntries(API_ROUTES.map((route) => [route, API])),
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // e2e/ son las pruebas de Playwright: corren con npm run e2e, no con Vitest
    exclude: ['e2e/**', 'node_modules/**'],
    css: false,
  },
})
