import type { ItineraryItem, Trip } from './types'

export type Ponto = { lat: number; lng: number }

/** Distância em linha reta (haversine), em km. */
export function haversineKm(a: Ponto, b: Ponto): number {
  const R = 6371, rad = (g: number) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Raio padrão para aceitar um ponto como "dentro da cidade do destino". */
export const RAIO_CIDADE_KM = 30
export const dentroDaCidade = (p: Ponto, centro: Ponto, raioKm = RAIO_CIDADE_KM) => haversineKm(p, centro) <= raioKm

export type Hospedagem = { nome: string; endereco: string; ponto: Ponto | null }
/** Hospedagem da viagem; sem nome salvo, usa o nome do orçamento de hospedagem escolhido. */
export function hospedagemDaViagem(t: Pick<Trip, 'lodging_name' | 'lodging_address' | 'lodging_lat' | 'lodging_lng'>, nomeDoOrcamento?: string | null): Hospedagem {
  return { nome: t.lodging_name?.trim() || nomeDoOrcamento || '', endereco: t.lodging_address?.trim() ?? '', ponto: t.lodging_lat != null && t.lodging_lng != null ? { lat: t.lodging_lat, lng: t.lodging_lng } : null }
}

export const pontoDoItem = (i: Pick<ItineraryItem, 'place_lat' | 'place_lng'>): Ponto | null => (i.place_lat != null && i.place_lng != null ? { lat: i.place_lat, lng: i.place_lng } : null)

const min = (hhmm: string | null | undefined) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const hhPad = (hhmm: string) => { const [h, m] = hhmm.split(':'); return m === '00' ? `${h}h` : `${h}h${m}` }

/**
 * "Fora do horário": o horário do item (mais a duração) cai fora do funcionamento. 24 horas nunca fica fora.
 * Sem horário no item, sem funcionamento informado ou sem abertura/fechamento, não há o que avaliar.
 */
export function foraDoHorario(i: Pick<ItineraryItem, 'time' | 'duration_min' | 'open_24h' | 'open_time' | 'close_time'>): boolean {
  if (i.open_24h) return false
  const ini = min(i.time), abre = min(i.open_time), fecha = min(i.close_time)
  if (ini == null || (abre == null && fecha == null)) return false
  const fim = ini + (i.duration_min ?? 0)
  return (abre != null && ini < abre) || (fecha != null && fim > fecha)
}

export function textoFuncionamento(i: Pick<ItineraryItem, 'opening_hours' | 'open_24h' | 'open_time' | 'close_time'>): string {
  if (i.open_24h) return 'Aberto 24 horas'
  if (i.open_time && i.close_time) return `Aberto ${hhPad(i.open_time)}-${hhPad(i.close_time)}${i.opening_hours ? ` (${i.opening_hours})` : ''}`
  return i.opening_hours ? `Funcionamento: ${i.opening_hours}` : ''
}

export const opcoesDuracao = [30, 60, 90, 120, 150, 180, 240] as const
export function textoDuracao(m: number | null | undefined): string {
  if (!m) return ''
  const h = Math.floor(m / 60), r = m % 60
  return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`
}
export const rotuloDuracao = (m: number) => (m === 90 ? '1 h 30' : m === 150 ? '2 h 30' : textoDuracao(m).replace(' min', ' min'))

/** "Aberto 06h-20h, cerca de 2 h, cerca de 7 km da hospedagem em linha reta" (só o que houver). */
export function linhaDoItem(i: ItineraryItem, hospedagem: Ponto | null): string {
  const partes: string[] = []
  const f = textoFuncionamento(i); if (f) partes.push(f)
  if (i.duration_min) partes.push(`cerca de ${textoDuracao(i.duration_min)}`)
  const p = pontoDoItem(i)
  if (hospedagem && p) {
    const km = haversineKm(hospedagem, p)
    partes.push(km < 1 ? 'a menos de 1 km da hospedagem em linha reta' : `cerca de ${Math.round(km)} km da hospedagem em linha reta`)
  }
  const s = partes.join(', ')
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}

/** "cerca de 6 h de passeios" (soma das durações do dia); vazio se nenhum item tem duração. */
export function totalPlanejado(itens: Pick<ItineraryItem, 'duration_min'>[]): string {
  const total = itens.reduce((s, i) => s + (i.duration_min ?? 0), 0)
  if (!total) return ''
  const horas = Math.round((total / 60) * 2) / 2
  return `cerca de ${String(horas).replace('.', ',')} h de passeios`
}

/**
 * Ordena por proximidade da hospedagem (vizinho mais próximo, em linha reta) SÓ os itens sem horário.
 * Itens com horário não entram. Itens sem coordenadas ficam no fim, na ordem em que estavam.
 * Devolve os ids na nova ordem.
 */
export function ordenarPorProximidade(itens: ItineraryItem[], hospedagem: Ponto): string[] {
  const livres = itens.filter((i) => !i.time)
  const comPonto = livres.filter((i) => pontoDoItem(i)), semPonto = livres.filter((i) => !pontoDoItem(i))
  const ordem: ItineraryItem[] = []
  let atual: Ponto = hospedagem
  const resto = [...comPonto]
  while (resto.length) {
    let melhor = 0
    for (let k = 1; k < resto.length; k++) if (haversineKm(atual, pontoDoItem(resto[k])!) < haversineKm(atual, pontoDoItem(resto[melhor])!)) melhor = k
    const [prox] = resto.splice(melhor, 1)
    ordem.push(prox); atual = pontoDoItem(prox)!
  }
  return [...ordem, ...semPonto].map((i) => i.id)
}

/** Primeiro resultado do geocoding que cai DENTRO da cidade do destino (descarta homônimos de outras cidades). */
export function primeiroNaCidade<T extends { latitude: number; longitude: number }>(resultados: T[], centro: Ponto, raioKm = RAIO_CIDADE_KM): T | null {
  return resultados.find((r) => dentroDaCidade({ lat: r.latitude, lng: r.longitude }, centro, raioKm)) ?? null
}
