import { avisoDeContagem, avisoDoMes } from './avisos'
import { planoMensal } from './planoMensal'
import type { Goal, GoalContribution, Notification, Person, Row, Trip } from './types'

export const MARCOS = [30, 15, 7, 1] as const

const dia = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00').getTime()
export const diasAte = (data: string, hoje: string) => Math.round((dia(data) - dia(hoje)) / 86_400_000)

/** Marco de contagem regressiva que vale hoje: o menor marco (30, 15, 7 ou 1) que ainda cobre os dias restantes. */
export function marcoDe(dias: number): number | null {
  if (dias < 1 || dias > MARCOS[0]) return null
  return [...MARCOS].reverse().find((m) => dias <= m) ?? null
}

type Existente = Pick<Notification, 'milestone_key' | 'to_person'>
/**
 * Lembretes de contagem regressiva (30, 15, 7 e 1 dia) para as DUAS pessoas, sem repetir:
 * a chave é viagem + marco + pessoa. Rodar de novo no mesmo dia (ou no outro) não cria nada duplicado.
 * `querAvisar` aplica a preferência de cada pessoa.
 */
export function lembretesDeContagem(viagens: Trip[], hoje: string, existentes: Existente[], querAvisar: Record<Person, boolean> = { hugo: true, cecilia: true }): Omit<Notification, keyof Row>[] {
  const ja = new Set(existentes.filter((e) => e.milestone_key).map((e) => `${e.milestone_key}|${e.to_person}`))
  const novos: Omit<Notification, keyof Row>[] = []
  for (const v of viagens) {
    if (v.status === 'concluida') continue
    const dias = diasAte(v.start_date, hoje)
    const marco = marcoDe(dias)
    if (marco == null) continue
    const chave = `${v.id}:${marco}`, aviso = avisoDeContagem(dias, marco, v.name, v.start_date)
    for (const para of ['hugo', 'cecilia'] as const) {
      if (!querAvisar[para] || ja.has(`${chave}|${para}`)) continue
      ja.add(`${chave}|${para}`)
      novos.push({
        from_person: null, to_person: para, kind: 'lembrete', link: `/viagens/${v.id}`, read_at: null, milestone_key: chave,
        title: aviso.titulo, message: aviso.mensagem,
      })
    }
  }
  return novos
}

/** No começo do mês e a partir do dia 15: "você já guardou a sua parte?", só para quem ainda não respondeu. */
export function lembretesDoMes(metas: Goal[], aportes: GoalContribution[], viagens: Trip[], hoje: string, existentes: Existente[], querAvisar: Record<Person, boolean> = { hugo: true, cecilia: true }): Omit<Notification, keyof Row>[] {
  const ja = new Set(existentes.map((e) => `${e.milestone_key}|${e.to_person}`))
  const slot = Number(hoje.slice(8, 10)) >= 15 ? 'meio' : 'inicio'
  const novos: Omit<Notification, keyof Row>[] = []
  for (const meta of metas) {
    const plano = planoMensal(meta, aportes, hoje, viagens.find((v) => v.id === meta.trip_id))
    if (!plano) continue
    const chave = `mes:${meta.id}:${plano.mes}:${slot}`
    for (const para of ['hugo', 'cecilia'] as const) {
      const parte = plano.pessoas[para]
      if (parte.situacao !== 'aberto' || !querAvisar[para] || ja.has(`${chave}|${para}`)) continue
      const aviso = avisoDoMes(plano.mes, parte.aGuardar, meta.title, slot === 'meio')
      novos.push({
        from_person: null, to_person: para, kind: 'lembrete', link: meta.trip_id ? `/viagens/${meta.trip_id}` : '/metas', read_at: null, milestone_key: chave,
        title: aviso.titulo, message: aviso.mensagem,
      })
    }
  }
  return novos
}

export type Grupo<T> = { rotulo: 'Hoje' | 'Ontem' | 'Anteriores'; itens: T[] }
const diaLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Agrupa por Hoje, Ontem e Anteriores (dia do aparelho), do mais novo para o mais antigo. */
export function agruparPorDia<T extends { created_at: string }>(lista: T[], agora = new Date()): Grupo<T>[] {
  const hoje = diaLocal(agora), ontem = diaLocal(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1))
  const grupos: Grupo<T>[] = [{ rotulo: 'Hoje', itens: [] }, { rotulo: 'Ontem', itens: [] }, { rotulo: 'Anteriores', itens: [] }]
  for (const n of [...lista].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const d = diaLocal(new Date(n.created_at))
    grupos[d === hoje ? 0 : d === ontem ? 1 : 2].itens.push(n)
  }
  return grupos.filter((g) => g.itens.length > 0)
}

export function tempoRelativo(iso: string, agora = new Date()): string {
  const t = new Date(iso), min = Math.round((agora.getTime() - t.getTime()) / 60_000)
  const hora = t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  if (diaLocal(t) === diaLocal(agora)) return `há ${Math.floor(min / 60)} h`
  if (diaLocal(t) === diaLocal(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1))) return `ontem ${hora}`
  return `${t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${hora}`
}
