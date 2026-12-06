import { expect, test } from '@playwright/test'
import { PRODUCT, login } from './helpers'

// Caso de negocio: mantenimiento compra un repuesto nuevo y lo registra en el inventario
test.describe.configure({ mode: 'serial' })

test.describe('Gestión de productos', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, 'coordinador')
  })

  test('valida los campos obligatorios antes de enviar', async ({ page }) => {
    await page.goto('/productos/nuevo')
    await page.getByRole('button', { name: 'Crear producto' }).click()
    await expect(page.getByText('Escribe el código interno.')).toBeVisible()
    await expect(page.getByText('Escribe el nombre.')).toBeVisible()
    await expect(page.getByText('Elige la categoría.')).toBeVisible()
    await expect(page.getByText('Elige la unidad.')).toBeVisible()
    await expect(page).toHaveURL(/\/productos\/nuevo$/)
  })

  test('registra un producto nuevo con categoría, unidad y stock mínimo', async ({ page }) => {
    await page.goto('/productos/nuevo')
    await page.locator('#code').fill(PRODUCT.code)
    await page.locator('#name').fill(PRODUCT.name)
    await page.locator('#brand').fill(PRODUCT.brand)
    await page.locator('#cat').selectOption({ label: PRODUCT.category })
    await page.locator('#unit').selectOption({ label: 'Unit (u)' })
    await page.locator('#stock').fill(PRODUCT.initialStock)
    await page.locator('#min').fill(PRODUCT.minimum)
    await page.locator('#loc').fill(PRODUCT.location)
    await page.getByRole('button', { name: 'Crear producto' }).click()
    await expect(page.getByText('Producto creado.')).toBeVisible()
  })

  test('rechaza un código interno duplicado (backend, 409)', async ({ page }) => {
    await page.goto('/productos/nuevo')
    await page.locator('#code').fill(PRODUCT.code)
    await page.locator('#name').fill('Otro producto con el mismo código')
    await page.locator('#cat').selectOption({ label: PRODUCT.category })
    await page.locator('#unit').selectOption({ label: 'Unit (u)' })
    await page.locator('#min').fill('1')
    await page.getByRole('button', { name: 'Crear producto' }).click()
    await expect(page.getByText('Ya existe un registro con esos datos')).toBeVisible()
  })

  test('lo encuentra con la búsqueda y edita su ubicación', async ({ page }) => {
    await page.goto('/productos')
    await page.getByPlaceholder('Buscar por código, nombre o marca').fill(PRODUCT.code)
    const row = page.locator('tr', { hasText: PRODUCT.name })
    await expect(row).toBeVisible()
    // Stock 4 bajo el mínimo 6: el sistema lo marca como «Stock bajo»
    await expect(row).toContainText('Stock bajo')
    await row.click()
    await page.locator('#loc').fill('Estante B-04')
    await page.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(page.getByText('Cambios guardados.')).toBeVisible()
  })

  test('lo desactiva sin borrarlo y lo reactiva (eliminación lógica)', async ({ page }) => {
    await page.goto('/productos')
    await page.getByPlaceholder('Buscar por código, nombre o marca').fill(PRODUCT.code)
    await page.locator('tr', { hasText: PRODUCT.name }).click()
    await page.getByRole('button', { name: 'Desactivar' }).click()
    await page.getByRole('button', { name: 'Sí, desactivar' }).click()
    await expect(page.getByText('Producto desactivado.')).toBeVisible()

    // Ya no está entre los activos, pero se conserva entre los inactivos
    await page.goto('/productos')
    await page.getByPlaceholder('Buscar por código, nombre o marca').fill(PRODUCT.code)
    await expect(page.locator('tr', { hasText: PRODUCT.name })).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Estado' }).selectOption({ label: 'Inactivos' })
    const row = page.locator('tr', { hasText: PRODUCT.name })
    await expect(row).toBeVisible()
    await expect(row).toContainText('Inactivo')

    await row.click()
    await page.getByRole('button', { name: 'Reactivar' }).click()
    await expect(page.getByText('Producto reactivado.')).toBeVisible()
  })
})
