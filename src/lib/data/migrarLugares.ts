import { acharLugar, nomesDosEstados } from '@/data/popularPlaces'
import { carregarEstados, estadoDoPonto } from '../estados'
import { limparNomeDoLugar } from '../lugar'
import { destinations, notifications, trips } from './store'

type Entrada = { place: string; country_code: string; state_code?: string | null; latitude: number | null; longitude: number | null; coords_ok?: boolean }
const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
const porNomeDoEstado = new Map(Object.entries(nomesDosEstados).map(([uf, nome]) => [sem(nome), uf]))

/**
 * Regra de dados dos lugares do Brasil (pura, para teste): nome sem sufixo entre parênteses e UF preenchida.
 * A UF vem, em ordem: do que já existe; do que estava entre parênteses ("(Maranhão)" ou "(MA)"); do catálogo de lugares; do polígono dos estados (ponto nas coordenadas).
 */
export function planejarLugar(r: Entrada, siglaDoPonto: (lat: number, lon: number) => string | null = () => null): { place: string; state_code: string | null } {
  const place = limparNomeDoLugar(r.place)
  if (r.country_code !== 'BR') return { place, state_code: r.state_code ?? null }
  let uf = r.state_code || null
  if (!uf) {
    const dentro = /\(([^)]*)\)/.exec(r.place)?.[1]
    if (dentro) uf = nomesDosEstados[dentro.trim().toUpperCase()] ? dentro.trim().toUpperCase() : porNomeDoEstado.get(sem(dentro)) ?? null
  }
  if (!uf) uf = acharLugar('BR', place)?.state_code ?? null
  if (!uf && r.latitude != null && r.longitude != null && r.coords_ok !== false) uf = siglaDoPonto(r.latitude, r.longitude)
  return { place, state_code: uf }
}

const rotulo = (place: string, uf?: string | null) => (uf ? `${place}, ${uf}` : place)
let rodando: Promise<void> | null = null

/** Padroniza destinos e viagens já cadastrados (sem apagar nada) e avisa os dois, listando cada nome alterado (antes → depois). */
export function migrarLugares(): Promise<void> {
  return (rodando ??= (async () => {
    const alvos = destinations.all().filter((d) => d.country_code === 'BR' && !d.state_code && !planejarLugar(d).state_code)
    const estados = alvos.some((d) => d.coords_ok && d.latitude != null) ? await carregarEstados() : null
    const sigla = (lat: number, lon: number) => (estados ? estadoDoPonto(estados, lat, lon)?.properties.sigla ?? null : null)
    const mudancas: string[] = []
    for (const d of destinations.all()) {
      const n = planejarLugar(d, sigla)
      if (n.place === d.place && n.state_code === (d.state_code ?? null)) continue
      mudancas.push(`${rotulo(d.place, d.state_code)} → ${rotulo(n.place, n.state_code)}`)
      destinations.update(d.id, n)
    }
    for (const t of trips.all()) {
      const limpo = limparNomeDoLugar(t.place)
      if (limpo === t.place) continue
      mudancas.push(`${t.place} → ${limpo} (viagem)`)
      trips.update(t.id, { place: limpo })
    }
    if (mudancas.length) for (const p of ['hugo', 'cecilia'] as const) notifications.insert({ from_person: null, to_person: p, kind: 'sistema', title: 'Nomes de lugares padronizados', message: mudancas.join('; '), link: '/destinos', read_at: null, milestone_key: null })
  })().finally(() => (rodando = null)))
}
