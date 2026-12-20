import type { ChecklistItem, Expense, Goal, GoalContribution, ItineraryItem, Person, Trip } from './types'

export const LIMITE_ATIVIDADES = 6
export type Atividade = { id: string; tipo: 'gasto' | 'aporte' | 'checklist'; quando: string; pessoa: Person; texto: string; detalhe: string; /** valor em R$ já formatado, só quando a atividade tem valor */ valor: string | null; link: string }
type Ctx = { expenses: Expense[]; contributions: GoalContribution[]; checklist: ChecklistItem[]; goals: Goal[]; trips: Trip[]; nomes: Record<Person, string>; moeda: (v: number, m: Expense['currency']) => string }

/** "Quem fez o quê": gasto adicionado, valor guardado e item marcado, do mais recente para o mais antigo. */
export function atividadeRecente(c: Ctx, limite = LIMITE_ATIVIDADES): Atividade[] {
  const viagem = (id: string) => c.trips.find((t) => t.id === id)?.name ?? 'viagem'
  const lista: Atividade[] = [
    ...c.expenses.map((e) => ({ id: `g-${e.id}`, tipo: 'gasto' as const, valor: c.moeda(e.amount, e.currency), quando: e.created_at, pessoa: e.paid_by, texto: `${c.nomes[e.paid_by]} adicionou um gasto`, detalhe: `${e.description || 'Gasto'} · ${viagem(e.trip_id)}`, link: `/viagens/${e.trip_id}` })),
    ...c.contributions.map((a) => { const m = c.goals.find((g) => g.id === a.goal_id); return { id: `a-${a.id}`, tipo: 'aporte' as const, valor: c.moeda(a.amount, 'BRL'), quando: a.created_at, pessoa: a.person, texto: `${c.nomes[a.person]} guardou um valor`, detalhe: `Meta “${m?.title ?? 'meta'}”`, link: m?.trip_id ? `/viagens/${m.trip_id}` : '/metas' } }),
    ...c.checklist.filter((i) => i.done && i.checked_by && i.checked_at).map((i) => ({ id: `c-${i.id}`, tipo: 'checklist' as const, valor: null, quando: i.checked_at!, pessoa: i.checked_by!, texto: `${c.nomes[i.checked_by!]} marcou um item`, detalhe: `${i.text} · ${viagem(i.trip_id)}`, link: `/viagens/${i.trip_id}` })),
  ]
  return lista.sort((a, b) => b.quando.localeCompare(a.quando)).slice(0, limite)
}

export type EventoCronograma = { dia: string; hora: string | null; tipo: 'roteiro' | 'inicio' | 'fim' | 'prazo'; titulo: string; detalhe: string; link: string }
const somaDias = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)

/** Linha do tempo dos próximos 14 dias: roteiro (com horário, se houver), início e fim de viagens e prazos de metas. */
export function cronograma(c: { trips: Trip[]; itinerary: ItineraryItem[]; goals: Goal[] }, hoje: string, dias = 14): EventoCronograma[] {
  const ate = somaDias(hoje, dias - 1)
  const dentro = (d: string | null | undefined): d is string => !!d && d >= hoje && d <= ate
  const ev: EventoCronograma[] = []
  for (const t of c.trips) {
    if (dentro(t.start_date)) ev.push({ dia: t.start_date, hora: null, tipo: 'inicio', titulo: `Início da viagem: ${t.name}`, detalhe: t.place, link: `/viagens/${t.id}` })
    if (dentro(t.end_date)) ev.push({ dia: t.end_date, hora: null, tipo: 'fim', titulo: `Fim da viagem: ${t.name}`, detalhe: t.place, link: `/viagens/${t.id}` })
  }
  for (const i of c.itinerary) if (dentro(i.day)) ev.push({ dia: i.day, hora: i.time, tipo: 'roteiro', titulo: i.title, detalhe: [c.trips.find((t) => t.id === i.trip_id)?.name, i.place].filter(Boolean).join(' · '), link: `/viagens/${i.trip_id}` })
  for (const g of c.goals) if (g.status === 'ativa' && dentro(g.deadline)) ev.push({ dia: g.deadline, hora: null, tipo: 'prazo', titulo: `Prazo da meta: ${g.title}`, detalhe: '', link: g.trip_id ? `/viagens/${g.trip_id}` : '/metas' })
  return ev.sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? '99:99').localeCompare(b.hora ?? '99:99'))
}
