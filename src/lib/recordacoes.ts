import { normalizarLugar } from './countries'
import { fotosDoLivro } from './data/recordacoes'
import type { Destination, Memory, MemoryPhoto, Trip } from './types'

export type LocalDoLivro = { code: string; place: string; chave: string }

/** Onde o livro aconteceu: pela viagem ligada ou, na falta dela, pelo destino. */
export function localDoLivro(m: Memory, trips: Trip[], dests: Destination[]): LocalDoLivro | null {
  const t = trips.find((x) => x.id === m.trip_id)
  const d = dests.find((x) => x.id === (t?.destination_id ?? m.destination_id))
  const origem = t ?? d
  if (!origem) return null
  return { code: origem.country_code, place: origem.place, chave: normalizarLugar(origem.country_code, origem.place) }
}

export type Filtro = { pais?: string | null; lugar?: string | null }

/** Livros de um país ou de um lugar (chave "BR:foz do iguacu"). */
export function livrosDoLugar(livros: Memory[], trips: Trip[], dests: Destination[], f: Filtro): Memory[] {
  if (!f.pais && !f.lugar) return livros
  return livros.filter((m) => { const l = localDoLivro(m, trips, dests); return !!l && (f.lugar ? l.chave === f.lugar : l.code === f.pais) })
}

/** Resumo para a pré-visualização do mapa: quantos livros e as primeiras fotos (ou a capa do destino, se não houver fotos). */
export function previaDoLugar(livros: Memory[], fotos: MemoryPhoto[], trips: Trip[], dests: Destination[], f: Filtro, max = 3) {
  const doLugar = livrosDoLugar(livros, trips, dests, f)
  const urls = doLugar.flatMap((m) => fotosDoLivro(fotos, m.id)).map((x) => x.url).slice(0, max)
  const capa = urls.length ? null : dests.find((d) => d.cover_url && (f.lugar ? normalizarLugar(d.country_code, d.place) === f.lugar : d.country_code === f.pais))?.cover_url ?? null
  return { livros: doLugar, quantidade: doLugar.length, fotos: urls, capa }
}
