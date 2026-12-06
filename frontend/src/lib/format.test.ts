import { afterEach, describe, expect, it } from 'vitest'
import { fmtDate, fmtDateTime, setFormatSettings } from './format'

afterEach(() => setFormatSettings({ date_format: 'dd/mm/aaaa' }))

describe('fechas de calendario sin conversión de zona horaria', () => {
  it.each([
    ['2031-08-13', '13/08/2031', '08/13/2031', '2031-08-13'],
    ['2031-08-01', '01/08/2031', '08/01/2031', '2031-08-01'],
    ['2028-02-29', '29/02/2028', '02/29/2028', '2028-02-29'],
  ])('conserva el día de %s en los tres formatos', (source, dayFirst, monthFirst, iso) => {
    expect(fmtDate(source)).toBe(dayFirst)
    setFormatSettings({ date_format: 'mm/dd/aaaa' })
    expect(fmtDate(source)).toBe(monthFirst)
    setFormatSettings({ date_format: 'aaaa-mm-dd' })
    expect(fmtDate(source)).toBe(iso)
  })

  it('sigue interpretando las marcas de tiempo del servidor como UTC', () => {
    expect(fmtDateTime('2031-08-13T00:00:00')).toBe(fmtDateTime('2031-08-13T00:00:00Z'))
    expect(fmtDateTime('2031-08-13T00:00:00-05:00')).toBe(fmtDateTime('2031-08-13T05:00:00Z'))
  })

  it('muestra un guion cuando no hay una fecha válida', () => {
    expect(fmtDate(null)).toBe('—')
    expect(fmtDate('fecha inválida')).toBe('—')
  })
})
