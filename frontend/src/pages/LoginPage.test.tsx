import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { DEFAULT_TENANT } from '../config/tenant'
import { LoginPage } from './LoginPage'

vi.mock('../app/AuthProvider', () => ({ useAuth: () => ({ user: null, login: vi.fn() }) }))
vi.mock('../app/ThemeProvider', () => ({ useTheme: () => ({ tenant: DEFAULT_TENANT, theme: 'claro' }) }))

describe('Inicio de sesión integrado con main', () => {
  it('conserva el diseño y abre la recuperación de contraseña', async () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/recuperar" element={<h1>Recuperar acceso</h1>} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Manos sosteniendo/ })).toHaveAttribute('src', '/brand/cosecha-cacao.jpg')
    await userEvent.click(screen.getByRole('button', { name: '¿Olvidaste la contraseña?' }))
    expect(screen.getByRole('heading', { name: 'Recuperar acceso' })).toBeInTheDocument()
  })
})
