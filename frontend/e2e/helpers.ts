import { expect, type APIRequestContext, type Page } from '@playwright/test'

/** Usuarios que crea e2e/prepare_db.py en la base E2E (datos de demostración). */
export const USERS = {
  coordinador: { email: 'coordinador.demo@example.com', name: 'Coordinadora Demo' },
  operador: { email: 'operador.demo@example.com', name: 'Operador Demo' },
  lectura: { email: 'lectura.demo@example.com', name: 'Consulta Demo' },
} as const
export type Role = keyof typeof USERS

export const PASSWORD = process.env.E2E_PASSWORD ?? 'E2e-Demo-2026'
export const API = 'http://127.0.0.1:8010'

/** Producto de la demostración: el departamento compra un repuesto nuevo. */
export const PRODUCT = {
  code: 'DEMO-RD-6206',
  name: 'Rodamiento 6206-2RS (demo)',
  brand: 'SKF',
  category: 'Spare Parts',
  initialStock: '4',
  minimum: '6',
  location: 'Estante B-03',
}

/** Inicia sesión por la pantalla de login, como una persona. */
export async function login(page: Page, role: Role) {
  await page.goto('/login')
  await page.locator('#email').fill(USERS[role].email)
  await page.locator('#password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible()
}

export async function logout(page: Page) {
  await page.context().clearCookies()
  await page.evaluate(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
}

/** Token de acceso por la API, para comprobar que el backend también protege las operaciones. */
export async function apiToken(request: APIRequestContext, role: Role): Promise<string> {
  const res = await request.post(`${API}/auth/login`, { data: { email: USERS[role].email, password: PASSWORD, remember_me: false } })
  expect(res.ok()).toBeTruthy()
  return (await res.json()).access_token as string
}
