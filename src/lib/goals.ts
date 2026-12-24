import type { Goal, GoalContribution, Person, Trip } from './types'

export type Situacao = 'concluida' | 'no_ritmo' | 'atrasada'
export const rotuloSituacao: Record<Situacao, string> = { concluida: 'Concluída', no_ritmo: 'No ritmo', atrasada: 'Atrasada' }

const MS_DIA = 86_400_000
const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00').getTime()

export const totalGuardado = (aportes: GoalContribution[]) => Math.round(aportes.reduce((s, a) => s + a.amount, 0) * 100) / 100

export function guardadoPorPessoa(aportes: GoalContribution[]): Record<Person, number> {
  const r: Record<Person, number> = { hugo: 0, cecilia: 0 }
  for (const a of aportes) r[a.person] += a.amount
  return r
}

/** Percentual do progresso, sem passar de 100. */
export const percentual = (atual: number, alvo: number) => (alvo > 0 ? Math.min(100, Math.round((atual / alvo) * 100)) : 0)

/** Meses que faltam até o prazo (conta o mês corrente; mínimo 1). */
export function mesesRestantes(prazo: string, hoje: string) {
  const a = new Date(hoje + 'T12:00:00')
  const b = new Date(prazo + 'T12:00:00')
  const meses = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) + (b.getDate() >= a.getDate() ? 1 : 0)
  return Math.max(1, meses)
}

/** Quanto precisa ser guardado por mês, a partir de hoje, para chegar a tempo. */
export function valorMensalNecessario(alvo: number, guardado: number, prazo: string | null, hoje: string) {
  const falta = Math.max(0, alvo - guardado)
  if (falta === 0) return 0
  if (!prazo) return falta
  return Math.ceil((falta / mesesRestantes(prazo, hoje)) * 100) / 100
}

/** Quanto já deveria estar guardado hoje, em ritmo linear entre a criação da meta e o prazo. */
export function esperadoAteHoje(alvo: number, criadaEm: string, prazo: string, hoje: string) {
  const ini = dia(criadaEm)
  const fim = dia(prazo)
  if (fim <= ini) return alvo
  const frac = Math.min(1, Math.max(0, (dia(hoje) - ini) / (fim - ini)))
  return Math.round(alvo * frac * 100) / 100
}

export function situacaoFinanceira(meta: Goal, aportes: GoalContribution[], hoje: string): Situacao {
  const alvo = meta.target_amount ?? 0
  const guardado = totalGuardado(aportes)
  if (alvo > 0 && guardado >= alvo) return 'concluida'
  if (!meta.deadline) return 'no_ritmo'
  return guardado >= esperadoAteHoje(alvo, meta.created_at, meta.deadline, hoje) ? 'no_ritmo' : 'atrasada'
}

/** Meta de quantidade: conta as viagens do ano com status reservada ou concluída. */
export function progressoQuantidade(meta: Goal, viagens: Trip[]) {
  const doAno = viagens.filter((v) => (meta.year ? Number(v.start_date.slice(0, 4)) === meta.year : true) && (v.status === 'reservada' || v.status === 'concluida'))
  const alvo = meta.target_quantity ?? 0
  return { atual: doAno.length, alvo, pct: percentual(doAno.length, alvo), viagens: doAno }
}

export function situacaoQuantidade(meta: Goal, viagens: Trip[], hoje: string): Situacao {
  const { atual, alvo } = progressoQuantidade(meta, viagens)
  if (alvo > 0 && atual >= alvo) return 'concluida'
  if (!meta.year) return 'no_ritmo'
  const ano = Number(hoje.slice(0, 4))
  if (ano > meta.year) return 'atrasada'
  if (ano < meta.year) return 'no_ritmo'
  const fracAno = (dia(hoje) - dia(`${meta.year}-01-01`)) / (365 * MS_DIA)
  return atual >= alvo * fracAno ? 'no_ritmo' : 'atrasada'
}

/** A meta é do casal: o valor informado por pessoa vale o dobro no total. */
export const totalDaMetaDoCasal = (valor: number, porPessoa: boolean) => (porPessoa ? valor * 2 : valor)

/** Trechos da barra segmentada: um por pessoa, proporcionais ao valor-alvo (nunca passam de 100% juntos). */
export function segmentosDaMeta(aportes: GoalContribution[], alvo: number) {
  const por = guardadoPorPessoa(aportes)
  const total = por.hugo + por.cecilia
  const escala = alvo > 0 && total > alvo ? alvo / total : 1
  return (['hugo', 'cecilia'] as const).map((person) => ({ person, valor: por[person], pct: alvo > 0 ? Math.min(100, (por[person] / alvo) * 100 * escala) : 0 }))
}

/** Ordem escolhida pelo casal; as sem ordem vão para o fim, na ordem em que foram criadas. */
export const ordenarMetas = (metas: Goal[]) => [...metas].sort((a, b) => (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
/** `ids`: as metas da tela, na ordem nova. As que não estão na tela ficam onde estavam. Devolve só o que mudou. */
export function novaOrdem(todas: Goal[], ids: string[]): { id: string; sort_order: number }[] {
  const fila = [...ids]
  return ordenarMetas(todas).map((m) => (ids.includes(m.id) ? fila.shift()! : m.id)).map((id, i) => ({ id, sort_order: i })).filter((x) => todas.find((m) => m.id === x.id)!.sort_order !== x.sort_order)
}
