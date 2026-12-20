import { describe, expect, it } from 'vitest'
import { linkGoogleVoos, metaAtingida } from './prices'
import type { PriceLog } from './types'

const p = (price: number, observed_on: string): PriceLog => ({ id: observed_on, created_at: '', updated_at: '', watch_id: 'a', observed_on, price, airline: 'LATAM' })

describe('alerta de preço', () => {
  it('não avisa sem preços registrados', () => expect(metaAtingida([], 1300)).toBe(false))
  it('avisa quando o último preço é igual ou menor que o alvo', () => {
    expect(metaAtingida([p(1500, '2027-01-01'), p(1300, '2027-01-02')], 1300)).toBe(true)
    expect(metaAtingida([p(1200, '2027-01-02')], 1300)).toBe(true)
  })
  it('não avisa se o preço subiu de novo', () => expect(metaAtingida([p(1200, '2027-01-01'), p(1600, '2027-01-02')], 1300)).toBe(false))
  it('monta o link do Google Voos com rota e datas', () =>
    expect(decodeURIComponent(linkGoogleVoos({ origin: 'MGF', destination_code: 'SCL', window_start: '2027-07-10', window_end: '2027-07-24' }))).toContain('from MGF to SCL on 2027-07-10 through 2027-07-24'))
})
