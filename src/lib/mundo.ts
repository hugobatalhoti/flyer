// Polígonos dos países (Natural Earth, via world-atlas). Carregado sob demanda: é um arquivo grande.
import { geoCentroid, geoContains } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import numericoParaAlfa2 from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'

export type PaisGeo = Feature<Geometry, { name: string }> & { alfa2: string | null }
export type Resolucao = '110m' | '50m'

const cache: Partial<Record<Resolucao, Promise<PaisGeo[]>>> = {}

export function converterPaises(topo: Topology): PaisGeo[] {
  const fc = feature(topo, topo.objects.countries as GeometryCollection) as FeatureCollection<Geometry, { name: string }>
  return fc.features.map((f) => ({ ...f, alfa2: numericoParaAlfa2.numericToAlpha2(String(f.id)) ?? null }) as PaisGeo)
}

export function carregarPaises(res: Resolucao = '50m'): Promise<PaisGeo[]> {
  return (cache[res] ??= (res === '50m' ? import('world-atlas/countries-50m.json') : import('world-atlas/countries-110m.json')).then((m) => converterPaises(m.default as unknown as Topology)))
}

/** Centro do país [lat, lon], usado quando a busca de coordenadas falha. */
export async function centroDoPais(alfa2: string): Promise<[number, number] | null> {
  const paises = await carregarPaises('110m')
  const p = paises.find((x) => x.alfa2 === alfa2.toUpperCase())
  if (!p) return null
  const [lon, lat] = geoCentroid(p)
  return [lat, lon]
}

export const coordenadasValidas = (lat: number | null, lon: number | null): lat is number =>
  lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180

/** O ponto [lat, lon] está dentro do polígono do país informado? */
export const pontoNoPais = (paises: PaisGeo[], alfa2: string, lat: number, lon: number): boolean => {
  const p = paises.find((x) => x.alfa2 === alfa2.toUpperCase())
  return !!p && coordenadasValidas(lat, lon) && geoContains(p, [lon, lat])
}

/** Centro do país [lat, lon] a partir da lista já carregada (o centroide cai dentro do país na maioria dos casos). */
export function centroDe(paises: PaisGeo[], alfa2: string): [number, number] | null {
  const p = paises.find((x) => x.alfa2 === alfa2.toUpperCase())
  if (!p) return null
  const [lon, lat] = geoCentroid(p)
  return [lat, lon]
}

/**
 * Regra de salvamento: coordenadas fora do país informado são rejeitadas e trocadas pelo centro do país.
 * Devolve `corrigida: true` quando houve troca. Se o país for desconhecido, mantém o que veio.
 */
export function coordenadasDoPais(paises: PaisGeo[], alfa2: string, lat: number | null, lon: number | null): { latitude: number; longitude: number; corrigida: boolean } | null {
  if (!paises.some((x) => x.alfa2 === alfa2.toUpperCase())) return coordenadasValidas(lat, lon) ? { latitude: lat, longitude: lon!, corrigida: false } : null
  if (lat != null && lon != null && pontoNoPais(paises, alfa2, lat, lon)) return { latitude: lat, longitude: lon, corrigida: false }
  const c = centroDe(paises, alfa2)
  return c ? { latitude: c[0], longitude: c[1], corrigida: true } : null
}
