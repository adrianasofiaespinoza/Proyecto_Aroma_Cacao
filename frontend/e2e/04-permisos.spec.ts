import { expect, test } from '@playwright/test'
import { API, apiToken, login } from './helpers'

test.describe('Seguridad y control de acceso', () => {
  test('solo lectura consulta el inventario pero no ve acciones para modificarlo', async ({ page }) => {
    await login(page, 'lectura')
    await page.goto('/productos')
    await expect(page.getByText('Acceso de solo lectura')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nuevo producto' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Usuarios' })).toHaveCount(0)
    // Escribir la ruta a mano tampoco abre el formulario
    await page.goto('/productos/nuevo')
    await expect(page).toHaveURL(/\/productos$/)
  })

  test('el backend rechaza la operación aunque se salte la interfaz (403)', async ({ request }) => {
    const token = await apiToken(request, 'lectura')
    const res = await request.post(`${API}/products`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { internal_code: 'HACK-001', name: 'Intento sin permiso', category_id: 1, unit_of_measure_id: 1, minimum_stock: 0 },
    })
    expect(res.status()).toBe(403)
  })

  test('sin token, la API responde 401', async ({ request }) => {
    const res = await request.get(`${API}/products`)
    expect(res.status()).toBe(401)
  })

  test('el operador puede pedir movimientos, pero no autorizarlos', async ({ request }) => {
    const token = await apiToken(request, 'operador')
    const pending = await request.get(`${API}/movements?status_filter=pending`, { headers: { Authorization: `Bearer ${token}` } })
    expect(pending.ok()).toBeTruthy()
    const movements = (await pending.json()) as { id: number }[]
    const target = movements[0]?.id ?? 1
    const res = await request.patch(`${API}/movements/${target}/authorize`, { headers: { Authorization: `Bearer ${token}` } })
    expect(res.status()).toBe(403)
  })
})
