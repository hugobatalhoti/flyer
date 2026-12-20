import { buscarLugar } from '../geo'
import { nomePaisSimples } from '../pais'
import { primeiroNaCidade, type Ponto } from '../roteiro'
import { itinerary, trips } from './store'
import type { Trip } from '../types'

/** Centro da cidade do destino: coordenadas da viagem quando confiáveis; senão busca a própria cidade. */
async function centroDaCidade(t: Trip): Promise<Ponto | null> {
  if (t.coords_ok && t.latitude != null && t.longitude != null) return { lat: t.latitude, lng: t.longitude }
  try {
    const r = (await buscarLugar(`${t.place}, ${nomePaisSimples(t.country_code)}`, t.country_code))[0]
    return r ? { lat: r.latitude, lng: r.longitude } : null
  } catch { return null }
}

/** Busca um lugar da cidade em segundo plano e só aceita resultado dentro dela. Nunca lança erro. */
export async function localizarNaCidade(consulta: string, t: Trip): Promise<Ponto | null> {
  if (!consulta.trim() || !navigator.onLine) return null
  const centro = await centroDaCidade(t)
  if (!centro) return null
  try {
    const a = primeiroNaCidade(await buscarLugar(`${consulta}, ${t.place}`, t.country_code), centro)
    return a ? { lat: a.latitude, lng: a.longitude } : null
  } catch { return null }
}

/** Geocodifica o item (se ainda sem coordenadas) e grava. */
export async function geocodificarItem(itemId: string) {
  const i = itinerary.all().find((x) => x.id === itemId)
  const t = i && trips.all().find((x) => x.id === i.trip_id)
  if (!i || !t || !i.place_name || i.place_lat != null) return
  const p = await localizarNaCidade(i.place_name, t)
  if (p) itinerary.update(i.id, { place_lat: p.lat, place_lng: p.lng })
}

/** Geocodifica a hospedagem (endereço ou nome) em segundo plano. Devolve se achou. */
export async function geocodificarHospedagem(tripId: string, consulta: string): Promise<boolean> {
  const t = trips.all().find((x) => x.id === tripId)
  if (!t) return false
  const p = await localizarNaCidade(consulta, t)
  trips.update(tripId, { lodging_lat: p?.lat ?? null, lodging_lng: p?.lng ?? null })
  return !!p
}

/** Completa os itens que têm local mas ainda não têm coordenadas. */
export async function completarCoordenadasDoRoteiro() {
  for (const i of itinerary.all().filter((x) => x.place_name && x.place_lat == null)) await geocodificarItem(i.id)
}
