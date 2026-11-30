import type { FormEventHandler, ReactNode } from 'react'
import { useTheme } from '../app/ThemeProvider'
import { APP_NAME, APP_VERSION } from '../config/tenant'
import { configuredBrandCss, displayIdentity } from '../config/identity'
import './LoginPage.css'

/**
 * Marco de las pantallas sin sesión (login, recuperar, restablecer y primera contraseña), con la
 * identidad visual de la empresa: foto y lema a la izquierda, logo y formulario a la derecha.
 */
/** long: formularios con más campos (recuperar, restablecer, primera contraseña), que usan la versión compacta. */
export function AuthFrame({ children, onSubmit, long }: { children: ReactNode; onSubmit?: FormEventHandler<HTMLFormElement>; long?: boolean }) {
  const { tenant, theme } = useTheme()
  const { isAroma, name: companyName, logoSrc } = displayIdentity(tenant)
  return (
    <main className={`login-page${isAroma ? ' login-page--aroma' : ''}${long ? ' login-page--long' : ''}`}>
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
        {onSubmit ? (
          <form className="login-form" onSubmit={onSubmit} noValidate>{children}</form>
        ) : (
          <div className="login-form">{children}</div>
        )}
        <footer className="login-footer"><span>{companyName}</span><span>{APP_NAME} {APP_VERSION}</span></footer>
      </div>
    </main>
  )
}

/** Encabezado de las pantallas de acceso: antetítulo, título y texto. */
export function AuthHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="login-heading">
      <span className="login-eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
