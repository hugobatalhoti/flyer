import { acharLugar } from '@/data/popularPlaces'
import { normalizarLugar } from './countries'
import { limparNomeDoLugar } from './lugar'
import type { Destination, Trip } from './types'

/** Dados de um destino novo (sem id nem datas, que o armazenamento acrescenta). */
export type NovoDestino = Omit<Destination, 'id' | 'created_at' | 'updated_at'>

export type PlanoDeVinculos = {
  /** Viagens que passam a apontar para um destino que já existe. */
  ligar: { tripId: string; destinoId: string }[]
  /** Destinos que não existiam (ex.: Ilha do Mel). O id é fixo para os dois aparelhos criarem a MESMA linha. */
  criar: { id: string; dados: NovoDestino; tripIds: string[] }[]
  /** Capa antiga de uma viagem (se algum dado antigo ainda a tiver) que vai para o destino, só quando ele não tem capa. */
  copiarCapa: { destinoId: string; url: string }[]
}

/** UUID estável a partir de um texto (FNV-1a em quatro voltas): o mesmo lugar sempre gera o mesmo id. */
export function idFixo(texto: string): string {
  const palavras = [0x811c9dc5, 0x01000193, 0xdeadbeef, 0x9e3779b1].map((semente) => {
    let h = semente >>> 0
    for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
    return h >>> 0
  })
  const hex = palavras.map((p) => p.toString(16).padStart(8, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

/** "Foz do Iguaçu, PR" vira "Foz do Iguaçu": o estado não faz parte do nome do lugar. */
const semUF = (t: string) => t.replace(/,\s*[A-Za-z]{2}$/, '').trim()

/** Chaves pelas quais uma viagem pode ser casada com um destino: o lugar e o nome, nessa ordem. */
export const chavesDaViagem = (t: Pick<Trip, 'country_code' | 'place' | 'name'>) =>
  [...new Set([t.place, t.name].filter(Boolean).map((x) => normalizarLugar(t.country_code, semUF(x))))]

const capaAntiga = (t: Trip): string | null => {
  const x = t as unknown as Record<string, unknown>
  for (const campo of ['cover_url', 'image_url', 'photo_url', 'imagem_url', 'foto_url']) { const v = x[campo]; if (typeof v === 'string' && v.trim()) return v }
  return null
}

/**
 * Garante que TODA viagem aponte para um destino (idempotente: sem nada a fazer, devolve listas vazias).
 * 1) vínculo já válido fica como está; 2) sem vínculo (ou apontando para destino apagado): casa pelo nome/lugar;
 * 3) sem destino correspondente: planeja criar um. Nunca apaga nem sobrescreve uma capa existente.
 */
export function planejarVinculos(trips: Trip[], dests: Destination[]): PlanoDeVinculos {
  const plano: PlanoDeVinculos = { ligar: [], criar: [], copiarCapa: [] }
  const porChave = new Map<string, Destination>()
  for (const d of [...dests].sort((a, b) => a.created_at.localeCompare(b.created_at))) { const k = normalizarLugar(d.country_code, d.place); if (!porChave.has(k)) porChave.set(k, d) }
  const ids = new Set(dests.map((d) => d.id))
  const novos = new Map<string, PlanoDeVinculos['criar'][number]>()
  const capaJaCopiada = new Set<string>()
  const talvezCopiar = (t: Trip, destinoId: string, destino?: Destination) => {
    const url = capaAntiga(t)
    if (url && !destino?.cover_url && !capaJaCopiada.has(destinoId)) { capaJaCopiada.add(destinoId); plano.copiarCapa.push({ destinoId, url }) }
  }
  for (const t of trips) {
    if (t.destination_id && ids.has(t.destination_id)) { talvezCopiar(t, t.destination_id, dests.find((d) => d.id === t.destination_id)); continue }
    const chaves = chavesDaViagem(t)
    const achado = chaves.map((k) => porChave.get(k)).find(Boolean)
    if (achado) { plano.ligar.push({ tripId: t.id, destinoId: achado.id }); talvezCopiar(t, achado.id, achado); continue }
    const chave = chaves[0]
    let novo = novos.get(chave)
    if (!novo) {
      const nome = limparNomeDoLugar(semUF(t.place || t.name))
      novo = {
        id: idFixo(`destino:${chave}`), tripIds: [],
        dados: {
          place: nome, country_code: t.country_code,
          state_code: t.country_code === 'BR' ? acharLugar('BR', nome)?.state_code ?? null : null,
          latitude: t.coords_ok ? t.latitude : null, longitude: t.coords_ok ? t.longitude : null, coords_ok: !!t.coords_ok && t.latitude != null && t.longitude != null,
          ideal_season: '', estimated_budget: null, notes: '', status: 'sonho', status_anterior: null,
          cover_url: null, cover_source: null, cover_attribution: null,
        },
      }
      novos.set(chave, novo)
    }
    novo.tripIds.push(t.id)
    const url = capaAntiga(t)
    if (url && !novo.dados.cover_url) novo.dados = { ...novo.dados, cover_url: url, cover_source: 'link' }
  }
  plano.criar = [...novos.values()]
  return plano
}
