import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../app/AuthProvider'
import { useTheme } from '../app/ThemeProvider'
import { Button, Checkbox, Field, IconButton, Notice, TextInput } from '../components/ui'
import { describeError, isApiError } from '../lib/errors'
import { APP_NAME, APP_VERSION } from '../config/tenant'
import { configuredBrandCss, displayIdentity } from '../config/identity'
import './LoginPage.css'

export function LoginPage() {
  const { user, login } = useAuth()
  const { tenant, theme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ title: string; message: string; code?: string; credentials: boolean } | null>(null)
  const { isAroma, name: companyName, logoSrc } = displayIdentity(tenant)

  if (user) return <Navigate to="/" replace />
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login({ email: email.trim(), password, remember_me: remember })
      navigate(from, { replace: true })
    } catch (err) {
      const d = describeError(err)
      const credentials = isApiError(err) && (err.code === 'CREDENCIALES' || err.status === 401)
      setError({ ...d, credentials })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className={`login-page${isAroma ? ' login-page--aroma' : ''}`}>
      {isAroma && <style>{configuredBrandCss(tenant, theme, 'login')}</style>}
      <section className="login-story" aria-label={companyName}>
        {isAroma && <img className="login-photo" src="/brand/cosecha-cacao.jpg" alt="Manos sosteniendo una mazorca de cacao durante la cosecha" />}
        <div className="login-story-top"><span className="login-dot" />{companyName}<span className="login-story-tag">{isAroma ? 'Ecuador' : APP_NAME}</span></div>
        <div className="login-story-copy">
          <span className="login-eyebrow">Cada recurso cuenta</span>
          <h2>Gestión de bodega<br />y mantenimiento.</h2>
          <p>Productos, existencias y movimientos.<br />La información de tu equipo, en un solo lugar.</p>
        </div>
        <div className="login-story-foot">{isAroma ? 'Del origen al cuidado de cada detalle.' : companyName}<span>01 / Acceso</span></div>
      </section>
      <div className="login-access">
        <div className="login-brand">
          {logoSrc ? <div className="login-logo"><img src={logoSrc} alt={companyName} /></div> : <span className="login-company">{tenant.shortName}</span>}
          <span className="login-product">Bodega · {tenant.product || 'Mantenimiento'}</span>
        </div>
        <form className="login-form" onSubmit={submit} noValidate>
          <div className="login-heading">
            <span className="login-eyebrow">Acceso al sistema</span>
            <h1>Iniciar sesión</h1>
            <p>Bienvenido de nuevo. Ingresa con el correo que te asignó el coordinador de mantenimiento.</p>
          </div>
          {error && (
            <Notice tone="danger" title={error.credentials ? 'Correo o contraseña incorrectos' : error.title} code={error.credentials ? undefined : error.code}>
              {error.credentials ? 'Revisa los datos e inténtalo de nuevo.' : error.message}
            </Notice>
          )}
          <Field label="Correo" htmlFor="email">
            <TextInput id="email" icon="envelope" type="email" autoComplete="username" placeholder="nombre@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </Field>
          <Field label="Contraseña" htmlFor="password" error={error?.credentials ? 'La contraseña no coincide con este correo.' : undefined}>
            <div className="login-password">
              <TextInput id="password" icon="lock" type={showPw ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <IconButton icon={showPw ? 'eye-slash' : 'eye'} label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPw ? 'true' : 'false'} onClick={() => setShowPw((s) => !s)} />
            </div>
          </Field>
          <Checkbox label="Recordarme en este equipo" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          <Button variant="primary" size="xl" block icon="box-arrow-in-right" type="submit" loading={busy} disabled={!email || !password}>Entrar</Button>
          <div className="login-help"><Button variant="ghost" icon="question-circle" onClick={() => navigate('/recuperar')}>¿Olvidaste la contraseña?</Button></div>
        </form>
        <footer className="login-footer"><span>{companyName}</span><span>{APP_NAME} {APP_VERSION}</span></footer>
      </div>
    </main>
  )
}
