import { describe, expect, it } from 'vitest'
import { atividadeRecente, LIMITE_ATIVIDADES } from './atividade'
import type { Expense } from './types'

const gasto = (i: number): Expense => ({ id: `e${i}`, created_at: `2026-06-${String(10 + i).padStart(2, '0')}T10:00:00.000Z`, updated_at: '', trip_id: 't1', amount: 10 + i, currency: 'BRL', exchange_rate: 1, category: 'outros', spent_on: '2026-06-26', description: `Item ${i}`, paid_by: 'hugo', share_hugo: 50, receipt_path: null })
const ctx = (n: number) => ({ expenses: Array.from({ length: n }, (_, i) => gasto(i)), contributions: [], checklist: [], goals: [], trips: [], nomes: { hugo: 'Hugo', cecilia: 'Cecília' }, moeda: (v: number) => `R$ ${v}` })

describe('atividade recente', () => {
  it('mostra no máximo 6, as mais novas primeiro', () => {
    const l = atividadeRecente(ctx(15))
    expect(LIMITE_ATIVIDADES).toBe(6)
    expect(l).toHaveLength(6)
    expect(l[0].id).toBe('g-e14')
  })
  it('traz o valor separado da descrição', () => {
    const [a] = atividadeRecente(ctx(1))
    expect(a.tipo).toBe('gasto')
    expect(a.valor).toBe('R$ 10')
    expect(a.detalhe).not.toContain('R$')
  })
})
