import { expect, test } from '@playwright/test'
import { PRODUCT, login, logout } from './helpers'

// El operador pide, el coordinador autoriza: el stock solo cambia al autorizar
test.describe.configure({ mode: 'serial' })

let entryUrl = ''

async function chooseProduct(page: import('@playwright/test').Page) {
  await page.getByPlaceholder('Buscar por código o nombre').fill(PRODUCT.code)
  await page.getByText(PRODUCT.name).first().click()
}

test.describe('Gestión de inventario', () => {
  test('el operador pide una entrada y queda pendiente sin tocar el stock', async ({ page }) => {
    await login(page, 'operador')
    await page.goto('/movimientos/nueva?tipo=entrada')
    await chooseProduct(page)
    await page.locator('#qty').fill('10')
    await page.locator('#reason').fill('Compra a proveedor, factura 001-245')
    await page.getByRole('button', { name: 'Enviar solicitud' }).click()
    await expect(page.getByText('Solicitud enviada.')).toBeVisible()
    await expect(page).toHaveURL(/\/movimientos\/\d+$/)
    entryUrl = page.url()
    await expect(page.getByText('Pendiente').first()).toBeVisible()
  })

  test('no deja pedir una salida mayor a lo disponible', async ({ page }) => {
    await login(page, 'operador')
    await page.goto('/movimientos/nueva?tipo=salida')
    await chooseProduct(page)
    // Hay 4 en stock: la entrada de 10 todavía no está autorizada
    await page.locator('#qty').fill('50')
    await page.locator('#reason').fill('Mantenimiento preventivo')
    await page.getByRole('button', { name: 'Enviar solicitud' }).click()
    await expect(page.getByText(/Máximo disponible: 4/)).toBeVisible()
    await expect(page).toHaveURL(/\/movimientos\/nueva/)
  })

  test('el coordinador autoriza la entrada y el stock sube de 4 a 14', async ({ page }) => {
    await login(page, 'coordinador')
    await page.goto(entryUrl)
    await expect(page.getByText('Operador Demo').first()).toBeVisible()
    await page.getByRole('button', { name: 'Autorizar y aplicar al stock' }).click()
    await page.getByRole('button', { name: 'Sí, autorizar y aplicar' }).click()
    await expect(page.getByText(/subió de 4 .* a 14/)).toBeVisible()
    await logout(page)
  })

  test('el historial muestra quién pidió y el movimiento autorizado (trazabilidad)', async ({ page }) => {
    await login(page, 'coordinador')
    await page.goto('/movimientos?estado=todos')
    await page.getByPlaceholder('Buscar por código, producto u OT').fill(PRODUCT.name)
    const row = page.locator('tr', { hasText: 'Operador Demo' }).first()
    await expect(row).toBeVisible()
    await expect(row).toContainText(/Autorizad/)
  })
})
