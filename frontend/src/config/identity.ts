import { DEFAULT_TENANT, type TenantConfig } from './tenant'
import { deriveTheme, isHexColor } from '../lib/company'

/** The supplied artwork is a fallback; saved company details always take precedence. */
export function displayIdentity(tenant: Pick<TenantConfig, 'name' | 'shortName' | 'logoSrc'>) {
  const isAroma = /aroma\s*cacao/i.test(`${tenant.name} ${tenant.shortName}`) || tenant.name === DEFAULT_TENANT.name
  return {
    isAroma,
    name: tenant.name === DEFAULT_TENANT.name ? 'Aroma Cacao' : tenant.name,
    logoSrc: tenant.logoSrc || (isAroma ? '/brand/aroma-cacao-logo.png' : undefined),
  }
}

/** Keep the requested preset for the original installation, and honor later custom colors. */
export function configuredBrandCss(tenant: TenantConfig, theme: 'claro' | 'oscuro', screen: 'workspace' | 'login' = 'workspace') {
  const { brandColor, accentColor } = tenant
  if (!isHexColor(brandColor) || !isHexColor(accentColor)) return ''
  if (brandColor.toLowerCase() === DEFAULT_TENANT.brandColor && accentColor.toLowerCase() === DEFAULT_TENANT.accentColor) return ''
  const palette = deriveTheme(brandColor, accentColor)[theme]
  const tokens = ['brand', 'brand-hover', 'on-brand', 'brand-tint', 'brand-ink', 'accent', 'on-accent', 'nav-bg', 'nav-active-bg', 'nav-ink', 'nav-ink-muted'] as const
  const declarations = tokens.map((key) => `--aroma-${key}:${palette[key]}`).join(';')
  const selector = screen === 'login' ? '.login-page--aroma' : '.aroma-workspace,body:has(.aroma-workspace) > .bd-overlay'
  return `${selector}{${declarations}}`
}
