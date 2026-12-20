import { describe, expect, it } from 'vitest'
import { agruparPorDia, diasAte, lembretesDeContagem, marcoDe } from './notificacoes'
import type { Trip } from './types'

const viagem = (id: string, start: string, status: Trip['status'] = 'planejando') => ({ id, name: `Viagem ${id}`, start_date: start, end_date: start, status }) as Trip

describe('contagem regressiva', () => {
  it('marcos em 30, 15, 7 e 1 dia', () => {
    expect(marcoDe(30)).toBe(30); expect(marcoDe(15)).toBe(15); expect(marcoDe(7)).toBe(7); expect(marcoDe(1)).toBe(1)
    expect(marcoDe(31)).toBeNull(); expect(marcoDe(0)).toBeNull(); expect(marcoDe(-3)).toBeNull()
  })
  it('gera um lembrete para cada pessoa no marco', () => {
    const r = lembretesDeContagem([viagem('a', '2027-01-20')], '2026-12-21', [])
    expect(r.map((n) => `${n.to_person}:${n.milestone_key}`).sort()).toEqual(['cecilia:a:30', 'hugo:a:30'])
  })
  it('é idempotente: rodar de novo não duplica', () => {
    const v = [viagem('a', '2027-01-20')]
    const primeira = lembretesDeContagem(v, '2026-12-21', [])
    const segunda = lembretesDeContagem(v, '2026-12-21', primeira.map((n) => ({ milestone_key: n.milestone_key, to_person: n.to_person })))
    expect(segunda).toHaveLength(0)
  })
  it('respeita a preferência de cada pessoa', () => {
    const r = lembretesDeContagem([viagem('a', '2027-01-20')], '2026-12-21', [], { hugo: true, cecilia: false })
    expect(r.map((n) => n.to_person)).toEqual(['hugo'])
  })
  it('ignora viagens concluídas e fora dos 30 dias', () => {
    expect(lembretesDeContagem([viagem('a', '2027-01-20', 'concluida'), viagem('b', '2027-06-01')], '2026-12-21', [])).toHaveLength(0)
  })
  it('se o app ficou fechado, usa o marco mais próximo uma única vez', () => {
    const r = lembretesDeContagem([viagem('a', '2026-12-28')], '2026-12-21', [])
    expect(r.every((n) => n.milestone_key === 'a:7')).toBe(true)
  })
  it('conta dias e agrupa em Hoje/Ontem/Anteriores', () => {
    expect(diasAte('2026-12-25', '2026-12-21')).toBe(4)
    const agora = new Date(2026, 11, 21, 15)
    const g = agruparPorDia([{ created_at: new Date(2026, 11, 21, 9).toISOString() }, { created_at: new Date(2026, 11, 20, 9).toISOString() }, { created_at: new Date(2026, 11, 1).toISOString() }], agora)
    expect(g.map((x) => x.rotulo)).toEqual(['Hoje', 'Ontem', 'Anteriores'])
  })
})
