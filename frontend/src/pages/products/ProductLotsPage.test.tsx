import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { ToastProvider } from '../../components/ui'

const { inventory } = vi.hoisted(() => ({ inventory: vi.fn() }))
vi.mock('../../api/useInventory', () => ({ useInventory: inventory }))
vi.mock('../../api/hooks', () => ({
  useCreateLot: () => ({ isPending: false }),
  useUpdateLot: () => ({ isPending: false }),
}))
vi.mock('../../app/AuthProvider', () => ({
  useSessionUser: () => ({ name: 'Prueba', role: 'coordinador' }),
}))
const { ProductLotsPage } = await import('./ProductLotsPage')

function renderLot(expiration: string | null) {
  inventory.mockReturnValue({
    isLoading: false,
    productById: new Map([[1, { id: 1, name: 'Aceite de prueba', internal_code: 'INS-008', requires_lot: true, status: 'active' }]]),
    lotsByProduct: new Map([[1, [{ id: 1, product_id: 1, lot_number: '234903', remaining_quantity: '1.00', expiration_date: expiration }]]]),
    unitOf: () => 'l',
  })
  render(<ToastProvider><MemoryRouter initialEntries={['/productos/1/lotes']}><Routes><Route path="/productos/:id/lotes" element={<ProductLotsPage />} /></Routes></MemoryRouter></ToastProvider>)
}

describe('un lote registrado puede no tener vencimiento', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 6, 12))
  })
  afterEach(() => vi.useRealTimers())

  it('conserva el número y muestra Sin vencimiento, sin llamarlo Sin lote', () => {
    renderLot(null)
    expect(screen.getAllByText('234903').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Sin vencimiento').length).toBeGreaterThan(0)
    expect(screen.queryByText('Sin lote', { exact: true })).not.toBeInTheDocument()
  })

  it('mantiene la fecha y el estado vigente de un lote fechado', () => {
    renderLot('2031-08-13')
    expect(screen.getAllByText('13/08/2031').length).toBeGreaterThan(0)
    expect(screen.queryByText('Sin vencimiento', { exact: true })).not.toBeInTheDocument()
    expect(screen.getAllByText('Vigente', { exact: true }).length).toBeGreaterThan(0)
  })
})
