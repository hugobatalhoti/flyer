import { describe, expect, it } from 'vitest'
import { agruparPorLugar, agruparPorPais, resumo, viagensVisitadas } from './countries'
import type { Expense, Trip } from './types'

const t = (p: Partial<Trip>): Trip => ({
  id: Math.random().toString(), created_at: '', updated_at: '', name: 'v', destination_id: null, place: 'Paris', country_code: 'FR', latitude: 48.85, longitude: 2.35, coords_ok: true,
  start_date: '2025-05-01', end_date: '2025-05-10', budget: 0, currency: 'BRL', status: 'concluida', approx_total: 1000, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, ...p,
})

describe('viagens visitadas', () => {
  const lista = [t({}), t({ place: 'Lyon', start_date: '2026-03-01', end_date: '2026-03-03' }), t({ status: 'planejando' }), t({ status: 'reservada' })]
  it('só entram viagens concluídas', () => expect(viagensVisitadas(lista, [])).toHaveLength(2))
  it('filtra por ano', () => expect(viagensVisitadas(lista, [], 2026)).toHaveLength(1))
  it('retroativa usa o gasto aproximado', () => expect(viagensVisitadas([t({ approx_total: 4200 })], [])[0].gasto).toBe(4200))
  it('usa os gastos detalhados quando existem', () => {
    const viagem = t({})
    const g = { trip_id: viagem.id, amount: 50, exchange_rate: 1 } as Expense
    expect(viagensVisitadas([viagem], [g])[0].gasto).toBe(50)
  })
})

describe('agrupamento por país', () => {
  const lista = viagensVisitadas([t({}), t({ place: 'Lyon' }), t({ country_code: 'CL', place: 'Santiago' }), t({ country_code: 'IT', place: 'Roma' }), t({ country_code: 'IT', place: 'Milão' }), t({ country_code: 'IT', place: 'Roma' })], [])
  it('ordena pelo país com mais viagens', () => {
    const g = agruparPorPais(lista)
    expect(g.map((x) => [x.code, x.viagens.length])).toEqual([['IT', 3], ['FR', 2], ['CL', 1]])
  })
  it('um marcador por lugar, com a contagem de viagens', () => {
    const lugares = agruparPorLugar(lista)
    expect(lugares).toHaveLength(5)
    expect(lugares.find((l) => l.place === 'Roma')?.viagens).toBe(2)
  })
  it('ignora lugares sem coordenadas', () => expect(agruparPorLugar(viagensVisitadas([t({ latitude: null, longitude: null })], []))).toHaveLength(0))
})

describe('resumo', () => {
  it('calcula totais e médias', () => {
    const r = resumo(viagensVisitadas([t({ approx_total: 3000 }), t({ approx_total: 1000, start_date: '2025-06-01', end_date: '2025-06-02' })], []))
    expect(r).toMatchObject({ paises: 1, viagens: 2, total: 4000, dias: 12, porViagem: 2000, porPessoa: 2000 })
    expect(r.porDia).toBeCloseTo(333.33, 1)
  })
  it('lista vazia não quebra', () => expect(resumo([])).toMatchObject({ paises: 0, viagens: 0, total: 0, porDia: 0 }))
})
