import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { ToastProvider } from '../../components/ui'
import { RecoverPage } from './RecoverPage'

const forgot = vi.fn()
vi.mock('../../api/endpoints', () => ({ forgotPassword: (...a: unknown[]) => forgot(...a) }))
vi.mock('../../app/ThemeProvider', () => ({ useTheme: () => ({ tenant: { name: 'Aroma Cacao S.A.', shortName: 'Aroma Cacao' } }) }))

function renderPage() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={['/recuperar']}>
        <Routes>
          <Route path="/recuperar" element={<RecoverPage />} />
          <Route path="/login" element={<p>Pantalla de login</p>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

describe('Recuperar contraseña por correo', () => {
  it('pide solo el correo y avisa que revise su bandeja', async () => {
    forgot.mockResolvedValueOnce(undefined)
    renderPage()
    expect(screen.queryByLabelText(/Contraseña nueva/)).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: /Correo/ }), ' luis@x.ec ')
    await userEvent.click(screen.getByRole('button', { name: /Enviar contraseña nueva/ }))
    await waitFor(() => expect(forgot).toHaveBeenCalledWith('luis@x.ec'))
    expect(await screen.findByText('Revisa tu correo')).toBeInTheDocument()
    expect(screen.getByText(/te pedirá que elijas una propia/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Ir a iniciar sesión/ }))
    expect(await screen.findByText('Pantalla de login')).toBeInTheDocument()
  })

  it('no envía un correo mal escrito', async () => {
    forgot.mockClear()
    renderPage()
    await userEvent.type(screen.getByRole('textbox', { name: /Correo/ }), 'luis')
    await userEvent.click(screen.getByRole('button', { name: /Enviar contraseña nueva/ }))
    expect(await screen.findByText('Escribe tu correo.')).toBeInTheDocument()
    expect(forgot).not.toHaveBeenCalled()
  })

  it('el ícono (i) explica que hay que cambiarla al entrar', async () => {
    renderPage()
    await userEvent.click(screen.getByRole('button', { name: /Qué es «Correo»/ }))
    expect(screen.getByRole('note')).toHaveTextContent(/tendrás que elegir una propia/)
  })
})
