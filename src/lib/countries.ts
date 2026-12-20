import { countTripDays } from './datas'
import { gastoDaViagem } from './finance'
import type { Expense, Trip } from './types'

export type ViagemComGasto = { viagem: Trip; gasto: number }
export type GrupoPais = { code: string; viagens: ViagemComGasto[] }
export type Lugar = { chave: string; place: string; code: string; latitude: number; longitude: number; viagens: number }

/** Só viagens concluídas entram no mapa e nos totais; destinos da lista de desejos nunca entram. */
export function viagensVisitadas(trips: Trip[], gastos: Expense[], ano: number | 'todos' = 'todos'): ViagemComGasto[] {
  return trips
    .filter((t) => t.status === 'concluida' && (ano === 'todos' || Number(t.start_date.slice(0, 4)) === ano))
    .map((t) => ({ viagem: t, gasto: gastoDaViagem(t, gastos.filter((g) => g.trip_id === t.id)) }))
    .sort((a, b) => b.viagem.start_date.localeCompare(a.viagem.start_date))
}

/** Agrupa por país, do que tem mais viagens para o que tem menos. */
export function agruparPorPais(lista: ViagemComGasto[]): GrupoPais[] {
  const mapa = new Map<string, ViagemComGasto[]>()
  for (const v of lista) mapa.set(v.viagem.country_code, [...(mapa.get(v.viagem.country_code) ?? []), v])
  return [...mapa].map(([code, viagens]) => ({ code, viagens })).sort((a, b) => b.viagens.length - a.viagens.length || a.code.localeCompare(b.code))
}

import { rotuloDaViagem } from './destinos'
import { limparNomeDoLugar } from './lugar'
const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
/** Chave estável de um lugar (país + nome sem acento nem parênteses): une viagens, destinos e livros do mesmo lugar. */
export const normalizarLugar = (code: string, place: string) => `${code}:${normalizar(limparNomeDoLugar(place))}`

/** Um marcador por lugar; o tamanho cresce com o número de viagens ao mesmo lugar. */
export function agruparPorLugar(lista: ViagemComGasto[], dests: { id: string; state_code?: string | null }[] = []): Lugar[] {
  const mapa = new Map<string, Lugar>()
  for (const { viagem: v } of lista) {
    if (v.latitude == null || v.longitude == null) continue
    const chave = normalizarLugar(v.country_code, v.place)
    const atual = mapa.get(chave)
    if (atual) atual.viagens++
    else mapa.set(chave, { chave, place: rotuloDaViagem(v, dests), code: v.country_code, latitude: v.latitude, longitude: v.longitude, viagens: 1 })
  }
  return [...mapa.values()]
}

const diasEntre = (a: string, b: string) => Math.max(1, countTripDays(a, b).dias)

export function resumo(lista: ViagemComGasto[]) {
  const paises = new Set(lista.map((v) => v.viagem.country_code)).size
  const total = lista.reduce((s, v) => s + v.gasto, 0)
  const dias = lista.reduce((s, v) => s + diasEntre(v.viagem.start_date, v.viagem.end_date), 0)
  const n = lista.length
  return { paises, viagens: n, total, dias, porViagem: n ? total / n : 0, porDia: dias ? total / dias : 0, porPessoa: total / 2 }
}
