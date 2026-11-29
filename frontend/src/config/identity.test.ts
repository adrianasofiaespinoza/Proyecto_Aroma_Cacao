import { describe, expect, it } from 'vitest'
import { configuredBrandCss, displayIdentity } from './identity'
import { DEFAULT_TENANT } from './tenant'

describe('Company identity in the redesigned screens', () => {
  it('keeps the full company name configured by support', () => {
    expect(displayIdentity({ name: 'Aroma Cacao S.A.', shortName: 'Aroma Cacao' }).name).toBe('Aroma Cacao S.A.')
  })
  it('uses an uploaded logo instead of replacing it with the bundled artwork', () => {
    expect(displayIdentity({ name: 'Aroma Cacao', shortName: 'Aroma Cacao', logoSrc: '/public/company/custom-logo.webp' }).logoSrc).toBe('/public/company/custom-logo.webp')
  })
  it('shows the supplied artwork before local settings are available', () => {
    expect(displayIdentity(DEFAULT_TENANT)).toEqual({ isAroma: true, name: 'Aroma Cacao', logoSrc: '/brand/aroma-cacao-logo.png' })
  })
  it('does not assign Aroma Cacao artwork to another configured company', () => {
    expect(displayIdentity({ name: 'Empresa de ejemplo', shortName: 'Ejemplo' })).toEqual({ isAroma: false, name: 'Empresa de ejemplo', logoSrc: undefined })
  })
  it('keeps the approved preset for the original default colors', () => {
    expect(configuredBrandCss(DEFAULT_TENANT, 'claro')).toBe('')
  })
  it('applies custom colors to the workspace and dialogs and updates them for dark mode', () => {
    const tenant = { ...DEFAULT_TENANT, brandColor: '#795f4c', accentColor: '#f29a16' }
    const light = configuredBrandCss(tenant, 'claro')
    expect(light).toContain('--aroma-brand:#795f4c')
    expect(light).toContain('body:has(.aroma-workspace) > .bd-overlay')
    expect(configuredBrandCss(tenant, 'oscuro')).not.toBe(light)
    expect(configuredBrandCss(tenant, 'claro', 'login')).toContain('.login-page--aroma{')
  })
})
