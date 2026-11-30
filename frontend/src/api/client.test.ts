import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiFetch, migrateLegacyKeys, tokenStorage } from './client'

const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

describe('apiFetch() con varias pestañas', () => {
  it('no cierra la sesión si otra pestaña renovó primero con el mismo refresh token', async () => {
    tokenStorage.setSession({ access_token: 'viejo', refresh_token: 'refresh-viejo' })
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const auth = new Headers(init?.headers).get('Authorization')
      if (url === '/auth/refresh') {
        // Mientras tanto, la otra pestaña ya guardó la sesión nueva
        tokenStorage.setSession({ access_token: 'nuevo', refresh_token: 'refresh-nuevo' })
        return json(401, { detail: 'Refresh token revoked' })
      }
      return auth === 'Bearer nuevo' ? json(200, { ok: true }) : json(401, { detail: 'Invalid or expired access token' })
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await apiFetch('/products')
    expect(res.status).toBe(200)
    expect(tokenStorage.getAccessToken()).toBe('nuevo')
  })

  it('reintenta con el token que guardó otra pestaña sin pedir otra renovación', async () => {
    tokenStorage.setSession({ access_token: 'viejo', refresh_token: 'r' })
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      const auth = new Headers(init?.headers).get('Authorization')
      if (auth === 'Bearer viejo') {
        tokenStorage.setSession({ access_token: 'nuevo' })
        return json(401)
      }
      return json(200)
    })
    vi.stubGlobal('fetch', fetchMock)

    expect((await apiFetch('/products')).status).toBe(200)
    expect(fetchMock.mock.calls.some(([url]) => url === '/auth/refresh')).toBe(false)
  })

  it('cierra la sesión si la renovación falla y nadie más renovó', async () => {
    tokenStorage.setSession({ access_token: 'viejo', refresh_token: 'refresh-viejo' })
    vi.stubGlobal('fetch', vi.fn(async () => json(401)))

    expect((await apiFetch('/products')).status).toBe(401)
    expect(tokenStorage.getAccessToken()).toBeNull()
  })
})

describe('claves de sesión sin el nombre de la empresa', () => {
  it('copia una vez la sesión guardada con las claves aroma_* y las borra', () => {
    localStorage.setItem('aroma_access_token', 'acceso')
    localStorage.setItem('aroma_refresh_token', 'renovar')
    localStorage.setItem('aroma_user', JSON.stringify({ id: 1 }))
    migrateLegacyKeys()
    expect(tokenStorage.getAccessToken()).toBe('acceso')
    expect(tokenStorage.getRefreshToken()).toBe('renovar')
    expect(tokenStorage.getUser()).toEqual({ id: 1 })
    expect(localStorage.getItem('aroma_access_token')).toBeNull()
  })

  it('no pisa una sesión nueva con una antigua', () => {
    tokenStorage.setSession({ access_token: 'nuevo' })
    localStorage.setItem('aroma_access_token', 'viejo')
    migrateLegacyKeys()
    expect(tokenStorage.getAccessToken()).toBe('nuevo')
    expect(localStorage.getItem('aroma_access_token')).toBeNull()
  })
})

describe('«Recordarme en este equipo»', () => {
  it('marcado: la sesión queda guardada aunque se cierre el navegador', () => {
    tokenStorage.setSession({ access_token: 'a', refresh_token: 'r', remember: true })
    expect(localStorage.getItem('bodega_access_token')).toBe('a')
    expect(sessionStorage.getItem('bodega_access_token')).toBeNull()
  })

  it('sin marcar: la sesión vive solo en esta pestaña y se borra al cerrar el navegador', () => {
    tokenStorage.setSession({ access_token: 'a', refresh_token: 'r', remember: false })
    expect(sessionStorage.getItem('bodega_access_token')).toBe('a')
    expect(localStorage.getItem('bodega_access_token')).toBeNull()
    expect(tokenStorage.isAuthenticated()).toBe(true)
  })

  it('las renovaciones siguen donde empezó la sesión', () => {
    tokenStorage.setSession({ access_token: 'a', refresh_token: 'r', remember: false })
    tokenStorage.setSession({ access_token: 'b', refresh_token: 'r2' })
    expect(sessionStorage.getItem('bodega_access_token')).toBe('b')
    expect(localStorage.getItem('bodega_access_token')).toBeNull()
  })

  it('un inicio de sesión nuevo borra la sesión anterior del otro almacenamiento', () => {
    tokenStorage.setSession({ access_token: 'viejo', remember: true })
    tokenStorage.setSession({ access_token: 'nuevo', remember: false })
    expect(localStorage.getItem('bodega_access_token')).toBeNull()
    expect(tokenStorage.getAccessToken()).toBe('nuevo')
  })

  it('cerrar sesión borra los dos', () => {
    tokenStorage.setSession({ access_token: 'a', remember: false })
    localStorage.setItem('bodega_access_token', 'x')
    tokenStorage.clearSession()
    expect(tokenStorage.getAccessToken()).toBeNull()
  })
})
