import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas End-to-End (e2e/*.spec.ts): un navegador real usa el frontend, que llama al
 * backend FastAPI, que guarda en PostgreSQL. Nada se simula.
 *
 * Puertos propios (5180 y 8010) y una base propia terminada en «_e2e», que se recrea vacía
 * en cada ejecución: nunca se mezclan con el servidor de desarrollo ni con datos reales.
 * Detalle en docs/testing/e2e.md.
 */
const here = dirname(fileURLToPath(import.meta.url))
const backendDir = resolve(here, '../backend')
const API_PORT = 8010
const WEB_PORT = 5180

function e2eDatabaseUrl(): string {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  // La misma conexión de backend/.env, con otra base: aroma_e2e
  const env = readFileSync(resolve(backendDir, '.env'), 'utf8')
  const url = env.match(/^DATABASE_URL=(.+)$/m)?.[1]?.trim()
  if (!url) throw new Error('Falta DATABASE_URL en backend/.env (o E2E_DATABASE_URL).')
  return url.replace(/\/[^/?]+(\?.*)?$/, '/aroma_e2e$1')
}

// El Python del entorno virtual del proyecto; en el CI, el del sistema
const python = process.env.E2E_PYTHON ?? resolve(here, '../.aroma_cacao/bin/python')

export default defineConfig({
  testDir: './e2e',
  // Las pruebas cuentan una historia sobre la misma base: van en orden, una a la vez
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  expect: { timeout: 8_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'e2e-report' }]],
  outputDir: 'e2e-results',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    viewport: { width: 1600, height: 900 },
    locale: 'es-EC',
    timezoneId: 'America/Guayaquil',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // npm run e2e:demo: navegador visible, más lento y con video de cada prueba
    video: process.env.E2E_VIDEO ? { mode: 'on', size: { width: 1600, height: 900 } } : 'off',
    launchOptions: { slowMo: Number(process.env.E2E_SLOWMO ?? 0) },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1600, height: 900 } } }],
  webServer: [
    {
      // Recrea la base E2E y levanta el backend sobre ella
      command: `"${python}" ../frontend/e2e/prepare_db.py && "${python}" -m uvicorn app.main:app --port ${API_PORT}`,
      cwd: backendDir,
      url: `http://127.0.0.1:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { DATABASE_URL: e2eDatabaseUrl(), EMAIL_BACKEND: 'console', PYTHONPATH: backendDir, LOG_LEVEL: 'WARNING' },
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      cwd: here,
      url: `http://localhost:${WEB_PORT}/login`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { API_PROXY_TARGET: `http://127.0.0.1:${API_PORT}` },
    },
  ],
})
