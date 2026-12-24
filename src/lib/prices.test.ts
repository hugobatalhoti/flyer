import { describe, expect, it } from 'vitest'
import { historicoDoAlerta, linkGoogleVoos, melhorData, metaAtingida } from './prices'
import type { PriceLog } from './types'

const p = (price: number, observed_on: string): PriceLog => ({ id: observed_on, created_at: '', updated_at: '', watch_id: 'a', observed_on, price, airline: 'LATAM' })

describe('alerta de preço', () => {
  it('não avisa sem preços registrados', () => expect(metaAtingida([], 1300)).toBe(false))
  it('avisa quando o último preço é igual ou menor que o alvo', () => {
    expect(metaAtingida([p(1500, '2027-01-01'), p(1300, '2027-01-02')], 1300)).toBe(true)
    expect(metaAtingida([p(1200, '2027-01-02')], 1300)).toBe(true)
  })
  it('não avisa se o preço subiu de novo', () => expect(metaAtingida([p(1200, '2027-01-01'), p(1600, '2027-01-02')], 1300)).toBe(false))
  it('mostra o dia mais barato por perto, com a consulta mais recente', () => {
    const a = { id: 'a', window_start: '2027-07-10', window_end: '2027-07-14' }
    const perto = (price: number, observed_on: string) => ({ ...p(price, observed_on), departure_on: '2027-07-12', return_on: '2027-07-16' })
    expect(melhorData([p(1500, '2027-03-01')], a, '2027-03-02')).toBeNull()
    expect(melhorData([p(1500, '2027-03-02'), perto(1200, '2027-03-02')], a, '2027-03-02')).toEqual({ ida: '2027-07-12', volta: '2027-07-16', preco: 1200, dasDatas: false })
    expect(melhorData([p(1500, '2027-03-02'), perto(1200, '2027-03-01'), perto(1700, '2027-03-02')], a, '2027-03-02')).toMatchObject({ preco: 1500, dasDatas: true })
    expect(historicoDoAlerta([p(1500, '2027-03-02'), perto(1200, '2027-03-02')], 'a')).toHaveLength(1)
  })
  it('monta o link do Google Voos com rota e datas', () =>
    expect(decodeURIComponent(linkGoogleVoos({ origin: 'MGF', destination_code: 'SCL', window_start: '2027-07-10', window_end: '2027-07-24' }))).toContain('from MGF to SCL on 2027-07-10 through 2027-07-24'))
})
