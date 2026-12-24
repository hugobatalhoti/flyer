import { describe, expect, it } from 'vitest'
import { esperadoAteHoje, guardadoPorPessoa, segmentosDaMeta, totalDaMetaDoCasal, mesesRestantes, percentual, progressoQuantidade, situacaoFinanceira, situacaoQuantidade, totalGuardado, valorMensalNecessario, novaOrdem, ordenarMetas } from './goals'
import type { Goal, GoalContribution, Trip } from './types'

const meta = (p: Partial<Goal>): Goal => ({
  scope: 'casal',
  id: 'm', created_at: '2027-01-01T12:00:00Z', updated_at: '', kind: 'financeira_geral', title: 'Reserva', target_amount: 12000,
  target_quantity: null, deadline: '2027-12-31', year: null, trip_id: null, destination_id: null, status: 'ativa', base_amount: null, planned_costs: {}, ...p,
})
const aporte = (amount: number, person: 'hugo' | 'cecilia' = 'hugo'): GoalContribution => ({ id: String(Math.random()), created_at: '', updated_at: '', goal_id: 'm', amount, contributed_on: '', person, note: '' })
const viagem = (status: Trip['status'], inicio: string): Trip => ({
  id: inicio + status, created_at: '', updated_at: '', name: 'x', destination_id: null, place: 'x', country_code: 'BR', latitude: 0, longitude: 0, coords_ok: true,
  start_date: inicio, end_date: inicio, budget: 0, currency: 'BRL', status, approx_total: null, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null,
})

describe('progresso das metas financeiras', () => {
  it('soma os aportes e separa por pessoa', () => {
    const a = [aporte(500), aporte(300, 'cecilia'), aporte(200)]
    expect(totalGuardado(a)).toBe(1000)
    expect(guardadoPorPessoa(a)).toEqual({ hugo: 700, cecilia: 300 })
  })
  it('calcula o percentual e não passa de 100', () => {
    expect(percentual(3000, 12000)).toBe(25)
    expect(percentual(20000, 12000)).toBe(100)
    expect(percentual(10, 0)).toBe(0)
  })
  it('marca concluída ao atingir o alvo', () => expect(situacaoFinanceira(meta({}), [aporte(12000)], '2027-03-01')).toBe('concluida'))
  it('no ritmo quando guardou o esperado até hoje', () => {
    const esperado = esperadoAteHoje(12000, '2027-01-01T12:00:00Z', '2027-12-31', '2027-07-01')
    expect(situacaoFinanceira(meta({}), [aporte(esperado)], '2027-07-01')).toBe('no_ritmo')
  })
  it('atrasada quando guardou menos que o esperado', () => expect(situacaoFinanceira(meta({}), [aporte(100)], '2027-07-01')).toBe('atrasada'))
  it('sem prazo, nunca fica atrasada', () => expect(situacaoFinanceira(meta({ deadline: null }), [], '2027-07-01')).toBe('no_ritmo'))
})

describe('valor mensal necessário', () => {
  it('conta o mês corrente', () => expect(mesesRestantes('2027-12-31', '2027-07-01')).toBe(6))
  it('divide o que falta pelos meses restantes', () => expect(valorMensalNecessario(12000, 6000, '2027-12-31', '2027-07-01')).toBe(1000))
  it('com prazo vencido, pede tudo no mês corrente', () => expect(valorMensalNecessario(1000, 400, '2027-01-10', '2027-03-01')).toBe(600))
  it('zero quando já chegou na meta', () => expect(valorMensalNecessario(1000, 1000, '2027-12-31', '2027-03-01')).toBe(0))
  it('sem prazo, pede o que falta', () => expect(valorMensalNecessario(1000, 250, null, '2027-03-01')).toBe(750))
})

describe('meta de quantidade (automática)', () => {
  const lista = [viagem('concluida', '2027-02-01'), viagem('reservada', '2027-07-10'), viagem('planejando', '2027-09-01'), viagem('concluida', '2026-05-01')]
  const m = meta({ kind: 'quantidade', target_amount: null, target_quantity: 3, year: 2027 })
  it('conta só reservadas e concluídas do ano', () => {
    const p = progressoQuantidade(m, lista)
    expect(p.atual).toBe(2)
    expect(p.pct).toBe(67)
    expect(p.viagens).toHaveLength(2)
  })
  it('conclui ao chegar na quantidade', () =>
    expect(situacaoQuantidade(m, [...lista, viagem('reservada', '2027-11-01')], '2027-03-01')).toBe('concluida'))
  it('fica atrasada no fim do ano sem chegar lá', () => expect(situacaoQuantidade(m, lista, '2027-12-15')).toBe('atrasada'))
})

describe('meta do casal', () => {
  it('valor por pessoa vale o dobro no total', () => {
    expect(totalDaMetaDoCasal(1000, true)).toBe(2000)
    expect(totalDaMetaDoCasal(2000, false)).toBe(2000)
  })
  it('barra segmentada: um trecho por pessoa, proporcional ao alvo', () => {
    const ap = (person: 'hugo' | 'cecilia', amount: number): GoalContribution => ({ id: person + amount, created_at: '', updated_at: '', goal_id: 'm', amount, contributed_on: '2027-01-02', person, note: '' })
    const [h, c] = segmentosDaMeta([ap('hugo', 300), ap('hugo', 200), ap('cecilia', 500)], 2000)
    expect(h).toMatchObject({ person: 'hugo', valor: 500, pct: 25 })
    expect(c).toMatchObject({ person: 'cecilia', valor: 500, pct: 25 })
  })
  it('passando do alvo, os trechos somam no máximo 100%', () => {
    const ap = (person: 'hugo' | 'cecilia', amount: number): GoalContribution => ({ id: person, created_at: '', updated_at: '', goal_id: 'm', amount, contributed_on: '2027-01-02', person, note: '' })
    const s = segmentosDaMeta([ap('hugo', 3000), ap('cecilia', 1000)], 2000)
    expect(s[0].pct + s[1].pct).toBeCloseTo(100)
  })
})

describe('ordem das metas', () => {
  const g = (id: string, sort_order?: number) => ({ id, sort_order, created_at: id }) as Goal
  const ids = (l: Goal[]) => l.map((x) => x.id).join('')
  const aplicar = (l: Goal[], nova: string) => { const m = novaOrdem(l, [...nova]); return ids(ordenarMetas(l.map((x) => ({ ...x, ...m.find((y) => y.id === x.id) })))) }
  it('sem ordem escolhida, vale a criação; meta nova vai para o fim', () => {
    expect(ids(ordenarMetas([g('b'), g('a')]))).toBe('ab')
    expect(ids(ordenarMetas([g('a'), g('c', 0), g('b', 1)]))).toBe('cba')
  })
  it('arrastar muda só as que estão na tela', () => {
    expect(aplicar([g('a'), g('b'), g('c')], 'cab')).toBe('cab')
    expect(aplicar([g('a'), g('b'), g('c'), g('d')], 'da')).toBe('dbca')
    expect(novaOrdem([g('a', 0), g('b', 1), g('c', 2)], ['b', 'a'])).toEqual([{ id: 'b', sort_order: 0 }, { id: 'a', sort_order: 1 }])
  })
})
