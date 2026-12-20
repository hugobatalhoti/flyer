import { describe, expect, it } from 'vitest'
import { converter } from './cambio'
import { calcularSaldo, dividir, emReais, gastoDaViagem, totalPorCategoria } from './finance'
import type { Expense, Settlement, Trip } from './types'

const gasto = (p: Partial<Expense>): Expense => ({
  id: 'g', created_at: '', updated_at: '', trip_id: 'v', amount: 100, currency: 'BRL', exchange_rate: 1,
  category: 'outros', spent_on: '2027-07-01', description: '', paid_by: 'hugo', share_hugo: 50, receipt_path: null, ...p,
})

describe('divisão de gastos', () => {
  it('divide 50/50 por padrão', () => expect(dividir(gasto({}))).toEqual({ hugo: 50, cecilia: 50, total: 100 }))
  it('aceita divisão ajustada', () => expect(dividir(gasto({ share_hugo: 70 }))).toMatchObject({ hugo: 70, cecilia: 30 }))
  it('a soma fecha mesmo com centavos quebrados', () => {
    const d = dividir(gasto({ amount: 100.01 }))
    expect(d.hugo + d.cecilia).toBeCloseTo(100.01, 2)
  })
  it('permite um pagar tudo (0% e 100%)', () => {
    expect(dividir(gasto({ share_hugo: 100 })).cecilia).toBe(0)
    expect(dividir(gasto({ share_hugo: 0 })).hugo).toBe(0)
  })
})

describe('conversão de moeda', () => {
  it('usa a cotação guardada no gasto', () => {
    expect(emReais(gasto({ amount: 50000, currency: 'CLP', exchange_rate: 0.0056 }))).toBe(280)
    expect(converter(10, 5.67)).toBe(56.7)
  })
  it('divide o valor já convertido', () =>
    expect(dividir(gasto({ amount: 50000, currency: 'CLP', exchange_rate: 0.0056 }))).toMatchObject({ hugo: 140, cecilia: 140 }))
})

describe('saldo do acerto de contas', () => {
  const acerto = (p: Partial<Settlement>): Settlement => ({ id: 'a', created_at: '', updated_at: '', trip_id: 'v', from_person: 'cecilia', to_person: 'hugo', amount: 60, paid_on: '', ...p })
  it('sem gastos não há dívida', () => expect(calcularSaldo([])).toBeNull())
  it('quem pagou tudo recebe metade', () => expect(calcularSaldo([gasto({ amount: 200 })])).toEqual({ devedor: 'cecilia', credor: 'hugo', valor: 100 }))
  it('compensa gastos pagos por pessoas diferentes', () =>
    expect(calcularSaldo([gasto({ amount: 300 }), gasto({ amount: 100, paid_by: 'cecilia' })])).toEqual({ devedor: 'cecilia', credor: 'hugo', valor: 100 }))
  it('zera quando pagaram o mesmo', () => expect(calcularSaldo([gasto({}), gasto({ paid_by: 'cecilia' })])).toBeNull())
  it('desconta acertos já pagos', () => expect(calcularSaldo([gasto({ amount: 200 })], [acerto({})])).toEqual({ devedor: 'cecilia', credor: 'hugo', valor: 40 }))
  it('respeita a divisão ajustada', () =>
    expect(calcularSaldo([gasto({ paid_by: 'cecilia', share_hugo: 30 })])).toEqual({ devedor: 'hugo', credor: 'cecilia', valor: 30 }))
  it('o acerto geral soma todas as viagens', () =>
    expect(calcularSaldo([gasto({ trip_id: 'a', amount: 100 }), gasto({ trip_id: 'b', amount: 100 })])).toMatchObject({ valor: 100 }))
})

describe('totais', () => {
  it('soma por categoria em reais', () =>
    expect(totalPorCategoria([gasto({ category: 'passeios' }), gasto({ category: 'passeios', amount: 50 }), gasto({ category: 'compras' })])).toEqual({ passeios: 150, compras: 100 }))
  it('viagem passada sem gastos usa o valor aproximado', () => {
    const t = { approx_total: 4200 } as Trip
    expect(gastoDaViagem(t, [])).toBe(4200)
    expect(gastoDaViagem(t, [gasto({ amount: 80 })])).toBe(80)
  })
})
