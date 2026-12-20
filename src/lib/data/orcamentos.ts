import { alternarEscolha, previstoDaViagem } from '../budgets'
import type { Budget } from '../types'
import { budgetCustom, budgets, trips } from './store'

/** O previsto da viagem é a soma dos orçamentos escolhidos (alimenta previsto contra real e a sugestão da meta). */
export function sincronizarPrevisto(tripId: string) {
  const t = trips.all().find((x) => x.id === tripId)
  if (!t) return
  const total = previstoDaViagem(budgets.all().filter((b) => b.trip_id === tripId))
  if (t.budget !== total) trips.update(tripId, { budget: total })
}

export type DadosOrcamento = Omit<Budget, 'id' | 'created_at' | 'updated_at' | 'trip_id' | 'chosen'>

export function salvarOrcamento(tripId: string, dados: DadosOrcamento, existente?: Budget) {
  let b: Budget
  if (existente) {
    // trocar de categoria tira a escolha (a regra de "um só escolhido" é da categoria)
    budgets.update(existente.id, { ...dados, ...(existente.category !== dados.category ? { chosen: false } : {}) })
    b = existente
  } else b = budgets.insert({ ...dados, trip_id: tripId, chosen: false })
  sincronizarPrevisto(tripId)
  return b
}

/** Escolher / remover a escolha. Devolve o que mudou, para o toast "Desfazer". */
export function definirEscolha(b: Budget, escolher: boolean) {
  const { ligar, desligar } = alternarEscolha(budgets.all().filter((x) => x.trip_id === b.trip_id), b, escolher)
  for (const id of desligar) budgets.update(id, { chosen: false })
  for (const id of ligar) budgets.update(id, { chosen: true })
  sincronizarPrevisto(b.trip_id)
  return { ligar, desligar }
}
export function desfazerEscolha(r: { ligar: string[]; desligar: string[] }, tripId: string) {
  for (const id of r.ligar) budgets.update(id, { chosen: false })
  for (const id of r.desligar) budgets.update(id, { chosen: true })
  sincronizarPrevisto(tripId)
}

export function duplicarOrcamento(b: Budget) {
  const { id: _a, created_at: _b, updated_at: _c, ...resto } = b // eslint-disable-line @typescript-eslint/no-unused-vars
  const novo = budgets.insert({ ...resto, name: `${b.name} (cópia)`, chosen: false })
  sincronizarPrevisto(b.trip_id)
  return novo
}

export function excluirOrcamento(b: Budget) {
  budgets.remove(b.id)
  sincronizarPrevisto(b.trip_id)
}

/** Guarda um chip criado à mão para os dois reutilizarem. */
export function salvarOpcaoPersonalizada(field: 'includes' | 'pros' | 'cons', category: Budget['category'], kind: string | null, label: string) {
  const l = label.trim()
  if (!l) return
  const existe = budgetCustom.all().some((c) => c.field === field && c.category === category && (c.kind ?? null) === kind && c.label.toLowerCase() === l.toLowerCase())
  if (!existe) budgetCustom.insert({ field, category, kind, label: l })
}
