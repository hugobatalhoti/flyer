import { describe, expect, it } from 'vitest'
import { lembretesDoMes } from './notificacoes'
import { metades, planoMensal, type Respostas } from './planoMensal'
import type { Goal, GoalContribution, Person } from './types'

const meta = (monthly_checks: Respostas = {}) => ({ id: 'm', kind: 'financeira_viagem', status: 'ativa', title: 'Viagem', target_amount: 3000, deadline: '2027-03-20', trip_id: null, monthly_checks }) as unknown as Goal
const aporte = (person: Person, amount: number, contributed_on: string) => ({ goal_id: 'm', person, amount, contributed_on }) as GoalContribution
const valores = (m: Goal, a: GoalContribution[], hoje: string, p: Person = 'hugo') => planoMensal(m, a, hoje)!.pessoas[p].parcelas.map((x) => x.valor)

describe('plano mensal por pessoa', () => {
  it('viagem em março, vista em janeiro: três meses, metade para cada um', () => {
    expect(planoMensal(meta(), [], '2027-01-02')!.meses).toEqual(['2027-01', '2027-02', '2027-03'])
    for (const p of ['hugo', 'cecilia'] as const) expect(valores(meta(), [], '2027-01-02', p)).toEqual([500, 500, 500])
  })
  it('quando um confirma, só a parte dele muda', () => {
    const p = planoMensal(meta({ '2027-01': { hugo: { status: 'guardado', valor: 500 } } }), [aporte('hugo', 500, '2027-01-05')], '2027-01-16')!
    expect(p.falta).toBe(2500)
    expect(p.pessoas.hugo).toMatchObject({ situacao: 'guardado', falta: 1000 })
    expect(p.pessoas.cecilia).toMatchObject({ situacao: 'aberto', aGuardar: 500 })
  })
  it('não guardei: soma no mês seguinte da mesma pessoa', () => {
    const m = meta({ '2027-01': { cecilia: { status: 'nao', valor: 500 } } })
    expect(valores(m, [], '2027-01-20', 'cecilia')).toEqual([1000, 500])
    expect(valores(m, [], '2027-02-01', 'cecilia')).toEqual([1000, 500])
    expect(valores(m, [aporte('hugo', 500, '2027-01-05')], '2027-02-01', 'hugo')).toEqual([500, 500])
  })
  it('dois meses sem guardar acumulam em março', () => {
    const m = meta({ '2027-01': { hugo: { status: 'nao', valor: 500 } }, '2027-02': { hugo: { status: 'nao', valor: 1000 } } })
    expect(valores(m, [], '2027-03-01')).toEqual([1500])
  })
  it('valor guardado à mão abate a parcela; passar da metade alivia o outro', () => {
    expect(planoMensal(meta(), [aporte('hugo', 200, '2027-01-03')], '2027-01-10')!.pessoas.hugo.aGuardar).toBe(300)
    expect(planoMensal(meta(), [aporte('hugo', 500, '2027-01-03')], '2027-01-10')!.pessoas.hugo.situacao).toBe('guardado')
    const p = planoMensal(meta(), [aporte('hugo', 2400, '2027-01-03')], '2027-01-10')!
    expect(p.pessoas.cecilia.falta).toBe(600)
    expect(p.falta).toBe(600)
  })
  it('não guardar no último mês não perde o valor que falta', () => {
    const p = planoMensal(meta({ '2027-03': { hugo: { status: 'nao', valor: 1500 } } }), [], '2027-03-05')!
    expect(p.pessoas.hugo).toMatchObject({ situacao: 'nao', falta: 1500, parcelas: [] })
  })
  it('centavos fecham o total e o prazo vencido não tem plano', () => {
    const p = planoMensal({ ...meta(), target_amount: 1000.01 } as Goal, [], '2027-01-01')!
    expect([...p.pessoas.hugo.parcelas, ...p.pessoas.cecilia.parcelas].reduce((a, b) => a + b.valor, 0)).toBeCloseTo(1000.01, 2)
    expect(planoMensal(meta(), [], '2027-03-21')).toBeNull()
    expect(metades(100.01)).toEqual({ hugo: 50.01, cecilia: 50 })
  })
  it('lembretes: começo e meio do mês, só para quem não respondeu, sem repetir', () => {
    const inicio = lembretesDoMes([meta()], [], [], '2027-01-01', [])
    expect(inicio.map((n) => n.to_person)).toEqual(['hugo', 'cecilia'])
    expect(lembretesDoMes([meta()], [], [], '2027-01-10', inicio)).toEqual([])
    expect(lembretesDoMes([meta()], [], [], '2027-01-15', inicio)[0].milestone_key).toBe('mes:m:2027-01:meio')
    const m = meta({ '2027-01': { hugo: { status: 'guardado', valor: 500 } } })
    expect(lembretesDoMes([m], [aporte('hugo', 500, '2027-01-02')], [], '2027-01-15', []).map((n) => n.to_person)).toEqual(['cecilia'])
  })
})
