import { diasDosPontos, type Ponto } from '../pontos'
import { ORIGEM, type Rota } from '../simulacao'
import type { DiaGuia } from '../catalogos/guias'

// Fontes abertas e sem chave: Wikidata (pontos turísticos) e OSRM (rota de carro). Cada destino é consultado uma vez e fica guardado no aparelho.
type Lugar = { latitude: number; longitude: number }
const chave = (tipo: string, d: Lugar) => `flyer:${tipo}:${d.latitude.toFixed(2)},${d.longitude.toFixed(2)}`

async function guardado<T>(k: string, buscar: () => Promise<T | null>): Promise<T | null> {
  try { const x = localStorage.getItem(k); if (x) return JSON.parse(x) as T } catch { /* sem armazenamento */ }
  if (!navigator.onLine) return null
  try {
    const r = await buscar()
    if (r) try { localStorage.setItem(k, JSON.stringify(r)) } catch { /* cheio: só não guarda */ }
    return r
  } catch { return null }
}
const json = async (url: string, headers?: HeadersInit) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(String(r.status)); return r.json() }

export const buscarRota = (d: Lugar) => guardado<Rota>(chave('rota', d), async () => {
  const j = await json(`https://router.project-osrm.org/route/v1/driving/${ORIGEM.longitude},${ORIGEM.latitude};${d.longitude},${d.latitude}?overview=false`)
  const r = j.routes?.[0]
  return r ? { km: Math.round(r.distance / 1000), min: Math.round(r.duration / 60) } : null
})

export const buscarDias = (d: Lugar) => guardado<DiaGuia[]>(chave('pontos', d), async () => {
  const sparql = `SELECT ?i ?iLabel ?c ?n (GROUP_CONCAT(DISTINCT ?t;separator=",") AS ?ts) WHERE { SERVICE wikibase:around { ?i wdt:P625 ?c. bd:serviceParam wikibase:center "Point(${d.longitude} ${d.latitude})"^^geo:wktLiteral; wikibase:radius "25". } ?i wikibase:sitelinks ?n. FILTER(?n>5) ?i wdt:P31 ?t. SERVICE wikibase:label { bd:serviceParam wikibase:language "pt-br,pt,es,en". } } GROUP BY ?i ?iLabel ?c ?n ORDER BY DESC(?n) LIMIT 250`
  const j = await json(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`, { Accept: 'application/sparql-results+json' })
  const pontos: Ponto[] = j.results.bindings.flatMap((b: Record<string, { value: string }>) => {
    const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(b.c.value)
    return m ? [{ nome: b.iLabel.value, lat: Number(m[2]), lng: Number(m[1]), fama: Number(b.n.value), tipos: b.ts.value.split(',').map((t) => t.split('/').pop()!) }] : []
  })
  const dias = diasDosPontos(pontos)
  return dias.length ? dias : null
})
