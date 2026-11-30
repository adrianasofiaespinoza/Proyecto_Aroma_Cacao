/**
 * Cliente HTTP: agrega el Bearer token, renueva el access token ante un 401
 * (una sola renovación aunque haya varias peticiones en vuelo, y sin cerrar la
 * sesión si otra pestaña renovó primero) y convierte las respuestas de error en
 * ApiError con mensajes de bodega.
 */
import { errorFromResponse, networkError } from '../lib/errors'
import type { User } from './types'

const TOKEN_KEY = 'bodega_access_token'
const REFRESH_KEY = 'bodega_refresh_token'
const USER_KEY = 'bodega_user'

/** Claves anteriores (Sprint 3 quitó el nombre de la empresa del código). Se copian una vez: nadie pierde su sesión. */
const LEGACY_KEYS: [string, string][] = [
  ['aroma_access_token', TOKEN_KEY],
  ['aroma_refresh_token', REFRESH_KEY],
  ['aroma_user', USER_KEY],
]

export function migrateLegacyKeys(): void {
  try {
    for (const [legacy, current] of LEGACY_KEYS) {
      const value = localStorage.getItem(legacy)
      if (value === null) continue
      if (localStorage.getItem(current) === null) localStorage.setItem(current, value)
      localStorage.removeItem(legacy)
    }
  } catch {
    /* almacenamiento bloqueado: no hay sesión que migrar */
  }
}
migrateLegacyKeys()

/**
 * «Recordarme en este equipo»:
 * - marcado: la sesión va en localStorage y sobrevive al cerrar el navegador (refresh de 30 días);
 * - sin marcar: va en sessionStorage y se borra al cerrar el navegador (o la pestaña).
 * Antes se guardaba siempre en localStorage y las dos opciones se veían iguales.
 */
const KEYS = [TOKEN_KEY, REFRESH_KEY, USER_KEY]

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn()
  } catch {
    return fallback
  }
}

/** Donde está la sesión actual: la de esta pestaña (sin Recordarme) o la persistente. */
function activeStore(): Storage | null {
  return safe(() => (sessionStorage.getItem(TOKEN_KEY) !== null ? sessionStorage : localStorage), null)
}

function read(key: string): string | null {
  return safe(() => sessionStorage.getItem(key) ?? localStorage.getItem(key), null)
}

export const tokenStorage = {
  getAccessToken: (): string | null => read(TOKEN_KEY),
  getRefreshToken: (): string | null => read(REFRESH_KEY),
  getUser: (): User | null => {
    try {
      const raw = read(USER_KEY)
      return raw ? (JSON.parse(raw) as User) : null
    } catch {
      return null
    }
  },
  /** remember solo se indica al iniciar sesión; las renovaciones siguen en el mismo lugar. */
  setSession: ({ access_token, refresh_token, user, remember }: { access_token?: string; refresh_token?: string; user?: User; remember?: boolean }) => {
    let store = activeStore()
    if (remember !== undefined) {
      tokenStorage.clearSession()
      store = safe(() => (remember ? localStorage : sessionStorage), null)
    }
    if (!store) return
    safe(() => {
      if (access_token) store.setItem(TOKEN_KEY, access_token)
      if (refresh_token) store.setItem(REFRESH_KEY, refresh_token)
      if (user) store.setItem(USER_KEY, JSON.stringify(user))
    }, undefined)
  },
  clearSession: () => {
    for (const key of KEYS) {
      safe(() => localStorage.removeItem(key), undefined)
      safe(() => sessionStorage.removeItem(key), undefined)
    }
  },
  isAuthenticated: (): boolean => Boolean(read(TOKEN_KEY)),
}


type SessionListener = () => void
const sessionListeners = new Set<SessionListener>()
/** Avisa a la app cuando la sesión se cierra por un refresh fallido. */
export function onSessionLost(listener: SessionListener): () => void {
  sessionListeners.add(listener)
  return () => sessionListeners.delete(listener)
}
function sessionLost() {
  tokenStorage.clearSession()
  sessionListeners.forEach((l) => l())
}

let refreshing: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return null
  try {
    const res = await fetch('/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
    if (!res.ok) {
      // Otra pestaña pudo renovar al mismo tiempo con este mismo refresh token: el servidor
      // lo da por usado (401), pero la otra pestaña ya guardó la sesión nueva. Se usa esa
      // en vez de cerrar la sesión.
      const stored = tokenStorage.getRefreshToken()
      if (stored && stored !== refreshToken) return tokenStorage.getAccessToken()
      return null
    }
    const data = (await res.json()) as { access_token: string; refresh_token: string }
    tokenStorage.setSession({ access_token: data.access_token, refresh_token: data.refresh_token })
    return data.access_token
  } catch {
    return null
  }
}

async function rawFetch(url: string, init: RequestInit, token: string | null): Promise<Response> {
  const headers = new Headers(init.headers ?? {})
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  try {
    return await fetch(url, { ...init, headers })
  } catch {
    throw networkError()
  }
}

/** fetch con sesión. Devuelve la Response; lanza ApiError si no hay conexión. */
export async function apiFetch(endpoint: string, init: RequestInit = {}): Promise<Response> {
  const usedToken = tokenStorage.getAccessToken()
  let response = await rawFetch(endpoint, init, usedToken)
  const isAuthCall = endpoint.startsWith('/auth/login') || endpoint.startsWith('/auth/refresh')
  if (response.status !== 401 || isAuthCall) return response

  // Otra pestaña ya renovó mientras esta petición viajaba: se reintenta con su token
  const storedToken = tokenStorage.getAccessToken()
  if (storedToken && storedToken !== usedToken) return rawFetch(endpoint, init, storedToken)

  if (!refreshing) {
    refreshing = refreshAccessToken().finally(() => {
      refreshing = null
    })
  }
  const newToken = await refreshing
  if (!newToken) {
    sessionLost()
    return response
  }
  response = await rawFetch(endpoint, init, newToken)
  return response
}

/** Petición JSON tipada: lanza ApiError en cualquier estado que no sea 2xx. */
export async function request<T>(endpoint: string, init: RequestInit = {}): Promise<T> {
  const res = await apiFetch(endpoint, init)
  if (!res.ok) throw await errorFromResponse(res)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export const json = (body: unknown): RequestInit => ({ body: JSON.stringify(body) })
