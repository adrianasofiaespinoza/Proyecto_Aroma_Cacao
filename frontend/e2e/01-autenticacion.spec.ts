import { expect, test } from '@playwright/test'
import { USERS, login } from './helpers'

test.describe('Autenticación y navegación', () => {
  test('rechaza credenciales incorrectas sin decir si el correo existe', async ({ page }) => {
    await page.goto('/login')
    await page.locator('#email').fill(USERS.coordinador.email)
    await page.locator('#password').fill('clave-incorrecta')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByText('Correo o contraseña incorrectos')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })

  test('sin sesión, una ruta interna lleva al login', async ({ page }) => {
    await page.goto('/productos')
    await expect(page).toHaveURL(/\/login/)
  })

  test('el coordinador entra y ve el panel de control y todos los módulos', async ({ page }) => {
    await login(page, 'coordinador')
    await expect(page.getByText(USERS.coordinador.name).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Por autorizar' })).toBeVisible()
    const nav = page.getByRole('complementary', { name: 'Navegación principal' })
    for (const item of ['Productos', 'Movimientos', 'Préstamos', 'Máquinas', 'Proveedores', 'Usuarios']) {
      await expect(nav.getByRole('link', { name: item })).toBeVisible()
    }
  })
})
