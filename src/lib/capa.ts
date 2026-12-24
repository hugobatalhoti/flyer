import type { Destination, Goal, Trip } from './types'

/**
 * A capa do destino (Destinos > "Trocar foto") é a ÚNICA fonte de imagem do app:
 * viagens, metas, Visão geral e mapa sempre resolvem a foto pelo destino ligado.
 */
export type TamanhoDaCapa = 'mini' | 'card' | 'banner' | 'grande'

/** Largura pedida a cada tamanho (px). Os valores são "degraus" aceitos pela Wikimedia. */
const largura: Record<TamanhoDaCapa, number> = { mini: 330, card: 500, banner: 960, grande: 1280 }
const degraus = [1280, 960, 500, 330]

/** O caminho da miniatura enviada é o da foto com "-t" antes da extensão (sem coluna nova no banco). */
export const caminhoDaMiniaturaDoDestino = (url: string) => url.replace(/\.webp(\?.*)?$/, '-t.webp$1')
const ehEnvioNoBucket = (url: string) => /\/storage\/v1\/object\/public\/destinos\/.+\.webp(\?.*)?$/.test(url)

/**
 * Endereços para tentar, do mais leve ao original. Se um não carregar (miniatura que não existe, degrau maior que a imagem),
 * o componente passa para o seguinte; o último é sempre o endereço guardado no destino.
 */
export function urlsDaCapa(url: string | null | undefined, tamanho: TamanhoDaCapa): string[] {
  if (!url) return []
  const cadeia: string[] = []
  if (/\/\d+px-/.test(url)) {
    // Wikimedia: o mesmo arquivo em vários tamanhos
    const alvo = largura[tamanho]
    for (const d of degraus.filter((x) => x <= alvo)) cadeia.push(url.replace(/\/\d+px-/, `/${d}px-`))
  } else if (ehEnvioNoBucket(url) && (tamanho === 'mini' || tamanho === 'card')) {
    cadeia.push(caminhoDaMiniaturaDoDestino(url))
  }
  cadeia.push(url)
  return [...new Set(cadeia)]
}

/**
 * O que vai para o servidor numa mudança de destino. Se a mudança não é da foto, a foto não vai junto:
 * um aparelho com dados antigos nunca devolve a capa velha por cima da que vocês escolheram.
 */
export function semCapaIntocada<T extends object>(tabela: string, linha: T, mudou: object): T {
  if (tabela !== 'destinations' || Object.keys(mudou).some((k) => k.startsWith('cover_'))) return linha
  return Object.fromEntries(Object.entries(linha).filter(([k]) => !k.startsWith('cover_'))) as T
}
export type ComCapa = Pick<Destination, 'id' | 'place' | 'country_code' | 'cover_url'> & Partial<Pick<Destination, 'state_code'>>

/** Destino ligado à viagem (o vínculo é sempre por destination_id). */
export const destinoDaViagem = <D extends { id: string }>(t: Pick<Trip, 'destination_id'> | null | undefined, dests: D[]): D | undefined =>
  t?.destination_id ? dests.find((d) => d.id === t.destination_id) : undefined

/** Destino de uma meta: pela viagem ligada ou, na falta dela, pelo destino da própria meta. Meta geral não tem destino. */
export function destinoDaMeta<D extends { id: string }>(m: Pick<Goal, 'trip_id' | 'destination_id'>, trips: Trip[], dests: D[]): D | undefined {
  const t = m.trip_id ? trips.find((x) => x.id === m.trip_id) : undefined
  return destinoDaViagem(t, dests) ?? (m.destination_id ? dests.find((d) => d.id === m.destination_id) : undefined)
}
