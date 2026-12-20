import type { Destination, DestinationStatus, Trip } from './types'
import { acharLugar } from '@/data/popularPlaces'
import { formatPlace, limparNomeDoLugar } from './lugar'

export const statusAtivos: DestinationStatus[] = ['sonho', 'planejando', 'reservado']
export type Ordem = 'nome' | 'orcamento' | 'epoca'
export type FiltrosDestinos = { busca: string; status: DestinationStatus[]; pais: string; mes: string; ordem: Ordem }
export const filtrosVazios: FiltrosDestinos = { busca: '', status: [], pais: 'todos', mes: 'todos', ordem: 'nome' }

export const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const
const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Meses (0 a 11) citados em "época ideal" (ex.: "julho (neve)", "dez a fev", "jun/jul"). Aceita nome inteiro ou abreviado. */
export function mesesDaEpoca(texto: string): number[] {
  const t = sem(texto)
  const achados = new Set<number>()
  meses.forEach((m, i) => { if (new RegExp(`\\b${sem(m).slice(0, 3)}[a-z]*\\b`).test(t)) achados.add(i) })
  // intervalo "dez a fev" / "dezembro até março"
  const m = t.match(/\b([a-z]{3})[a-z]*\s*(?:a|ate|-|–)\s*([a-z]{3})[a-z]*/)
  if (m) {
    const a = meses.findIndex((x) => sem(x).startsWith(m[1])), b = meses.findIndex((x) => sem(x).startsWith(m[2]))
    if (a >= 0 && b >= 0) for (let i = a; ; i = (i + 1) % 12) { achados.add(i); if (i === b) break }
  }
  return [...achados].sort((x, y) => x - y)
}

export const temFiltroAtivo = (f: FiltrosDestinos) => f.busca.trim() !== '' || f.status.length > 0 || f.pais !== 'todos' || f.mes !== 'todos' || f.ordem !== 'nome'

/**
 * Filtra e ordena. Sem status escolhido, mostra só os ativos (sonho, planejando, reservado);
 * os visitados aparecem ao marcar o status "Visitado".
 */
export function filtrarDestinos(lista: Destination[], f: FiltrosDestinos): Destination[] {
  const busca = sem(f.busca.trim())
  const status = f.status.length ? f.status : statusAtivos
  const mes = f.mes === 'todos' ? null : Number(f.mes)
  const r = lista.filter((d) =>
    status.includes(d.status) &&
    (f.pais === 'todos' || d.country_code === f.pais) &&
    (mes == null || mesesDaEpoca(d.ideal_season).includes(mes)) &&
    (!busca || sem(`${d.place} ${d.notes}`).includes(busca)))
  const porNome = (a: Destination, b: Destination) => a.place.localeCompare(b.place, 'pt-BR')
  if (f.ordem === 'orcamento') return r.sort((a, b) => (a.estimated_budget ?? Infinity) - (b.estimated_budget ?? Infinity) || porNome(a, b))
  if (f.ordem === 'epoca') return r.sort((a, b) => (mesesDaEpoca(a.ideal_season)[0] ?? 99) - (mesesDaEpoca(b.ideal_season)[0] ?? 99) || porNome(a, b))
  return r.sort(porNome)
}

/** Destinos que ainda podem virar viagem: tudo menos os já visitados (o que está sendo editado entra sempre). */
export const destinosDisponiveis = (lista: Destination[], atualId?: string | null) =>
  lista.filter((d) => d.status !== 'visitado' || d.id === atualId).sort((a, b) => a.place.localeCompare(b.place, 'pt-BR'))

const concluida = (t: Trip, hoje: string) => t.status === 'concluida' || t.end_date < hoje

/**
 * Automação do status do destino a partir das viagens ligadas a ele (idempotente):
 * - viagem criada → "planejando" (se estava em "sonho");
 * - viagem concluída (marcada ou com data final passada) → "visitado";
 * - viagem excluída ou reaberta → volta ao status anterior.
 * Devolve só o que precisa mudar.
 */
export function statusAutomatico(destinos: Destination[], viagens: Trip[], hoje: string): { id: string; patch: Partial<Destination> }[] {
  const patches: { id: string; patch: Partial<Destination> }[] = []
  for (const d of destinos) {
    const ligadas = viagens.filter((t) => t.destination_id === d.id)
    const antes = d.status_anterior
    if (ligadas.some((t) => concluida(t, hoje))) {
      if (d.status !== 'visitado') patches.push({ id: d.id, patch: { status: 'visitado', status_anterior: antes ?? d.status } })
    } else if (ligadas.length) {
      if (d.status === 'sonho') patches.push({ id: d.id, patch: { status: 'planejando', status_anterior: antes ?? 'sonho' } })
      else if (d.status === 'visitado' && antes) patches.push({ id: d.id, patch: { status: antes === 'sonho' ? 'planejando' : antes } })
    } else if (antes) {
      patches.push({ id: d.id, patch: { status: antes, status_anterior: null } })
    }
  }
  return patches
}

/** "Paraty, RJ" para destinos do Brasil; só o nome nos demais. */
export const rotuloLugar = (d: { place: string; state_code?: string | null }) => formatPlace(d.place, d.state_code)

/** "Cidade, UF" de uma viagem: o estado vem do destino ligado a ela ou, na falta, do catálogo de lugares do Brasil. */
export function rotuloDaViagem(t: { place: string; country_code: string; destination_id?: string | null }, dests: { id: string; state_code?: string | null }[]) {
  const uf = dests.find((d) => d.id === t.destination_id)?.state_code ?? (t.country_code === 'BR' ? acharLugar('BR', limparNomeDoLugar(t.place))?.state_code : null)
  return formatPlace(t.place, uf)
}

/** Quantos filtros do botão "Filtrar" estão ativos (status marcados, país e época); a ordenação não conta. */
export const contarFiltros = (f: FiltrosDestinos) => f.status.length + (f.pais !== 'todos' ? 1 : 0) + (f.mes !== 'todos' ? 1 : 0)
