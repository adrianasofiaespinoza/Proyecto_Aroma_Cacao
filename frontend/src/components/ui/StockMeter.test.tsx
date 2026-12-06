import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StockMeter } from './StockMeter'

describe('máximo informado y máximo ausente', () => {
  it('describe un máximo ausente sin convertirlo en cero', () => {
    render(<StockMeter current={1} min={0} />)
    expect(screen.getByTitle('Actual 1 · mínimo 0 · máximo sin definir')).toBeInTheDocument()
    expect(screen.getByText('Mín. 0')).toBeInTheDocument()
    expect(screen.queryByText(/Máx\./)).not.toBeInTheDocument()
  })

  it('conserva un máximo explícito de cero', () => {
    render(<StockMeter current={0} min={0} max={0} />)
    expect(screen.getByTitle('Actual 0 · mínimo 0 · máximo 0')).toBeInTheDocument()
    expect(screen.getByText('Mín. 0 · Máx. 0')).toBeInTheDocument()
  })

  it('muestra el máximo configurado cuando es positivo', () => {
    render(<StockMeter current={2} min={1} max={10} />)
    expect(screen.getByTitle('Actual 2 · mínimo 1 · máximo 10')).toBeInTheDocument()
    expect(screen.getByText('Mín. 1 · Máx. 10')).toBeInTheDocument()
  })
})
