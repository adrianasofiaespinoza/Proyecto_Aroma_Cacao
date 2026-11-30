import { describe, expect, it } from 'vitest'
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Modal } from './Modal'

/** Como en Usuarios: onClose es una función nueva en cada render. */
function FormInModal() {
  const [name, setName] = useState('')
  const [open, setOpen] = useState(true)
  return open ? (
    <Modal title="Nuevo usuario" onClose={() => setOpen(false)}>
      <label htmlFor="n">Nombre</label>
      <input id="n" value={name} onChange={(e) => setName(e.target.value)} />
    </Modal>
  ) : <p>Cerrado</p>
}

describe('Modal', () => {
  it('no roba el foco al escribir (antes saltaba al botón Cerrar con cada letra)', async () => {
    render(<FormInModal />)
    const input = screen.getByLabelText('Nombre')
    expect(input).toHaveFocus()
    await userEvent.type(input, 'Luis Cedeño')
    expect(input).toHaveValue('Luis Cedeño')
    expect(input).toHaveFocus()
  })

  it('se cierra con Escape', async () => {
    render(<FormInModal />)
    await userEvent.keyboard('{Escape}')
    expect(screen.getByText('Cerrado')).toBeInTheDocument()
  })
})
