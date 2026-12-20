import { destinoDaViagem } from './capa'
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

/** Destino do lugar (ou do país) mostrado no mapa: o das viagens concluídas mais recentes e, na falta, qualquer um com a mesma chave. Prefere o que tem capa. */
export function destinoDoFiltro(trips: Trip[], dests: Destination[], f: Filtro): Destination | undefined {
  const bate = (code: string, place: string) => (f.lugar ? normalizarLugar(code, place) === f.lugar : code === f.pais)
  const dasViagens = trips.filter((t) => bate(t.country_code, t.place)).sort((x, y) => y.start_date.localeCompare(x.start_date)).map((t) => destinoDaViagem(t, dests))
  const lista = [...dasViagens, ...dests.filter((d) => bate(d.country_code, d.place))].filter((d): d is Destination => !!d)
  return lista.find((d) => d.cover_url) ?? lista[0]
}

/**
 * Resumo para a pré-visualização do mapa: quantos livros, o destino (a CAPA dele é a imagem do cartão) e, só se o destino não tiver capa,
 * as fotos do álbum daquele lugar em ordem fixa (a escolha da melhor é feita por `escolherFotoDoAlbum`; a capa real nunca é alterada).
 */
export function previaDoLugar(livros: Memory[], fotos: MemoryPhoto[], trips: Trip[], dests: Destination[], f: Filtro) {
  const doLugar = livrosDoLugar(livros, trips, dests, f)
  const destino = destinoDoFiltro(trips, dests, f)
  const doAlbum = destino?.cover_url ? [] : doLugar.flatMap((m) => fotosDoLivro(fotos, m.id))
  return { livros: doLugar, quantidade: doLugar.length, destino, doAlbum }
}

export type Medida = { largura: number; altura: number }
/** Melhor foto do álbum para o cartão, sempre a mesma para as mesmas medidas: horizontal primeiro, depois a de melhor resolução; empate fica com a primeira do álbum. */
export function escolherFotoDoAlbum<T>(candidatas: { item: T; medida: Medida | null }[]): T | null {
  const medidas = candidatas.filter((c): c is { item: T; medida: Medida } => !!c.medida)
  if (!medidas.length) return null
  const nota = (m: Medida) => (m.largura / m.altura >= 1.2 ? 2 : m.largura >= m.altura ? 1 : 0)
  let melhor = medidas[0]
  for (const c of medidas.slice(1)) {
    const a = nota(c.medida), b = nota(melhor.medida)
    if (a > b || (a === b && c.medida.largura * c.medida.altura > melhor.medida.largura * melhor.medida.altura)) melhor = c
  }
  return melhor.item
}
