import type { PriceLog, PriceWatch } from './types'

export const historicoDoAlerta = (logs: PriceLog[], watchId: string) =>
  logs.filter((l) => l.watch_id === watchId).sort((a, b) => a.observed_on.localeCompare(b.observed_on))

/** Meta atingida: o preço mais recente registrado é igual ou menor que o alvo. */
export const metaAtingida = (historico: PriceLog[], alvo: number) => {
  const ultimo = historico.at(-1)
  return !!ultimo && ultimo.price <= alvo
}

/** Abre a busca do Google Voos já preenchida. */
export function linkGoogleVoos(a: Pick<PriceWatch, 'origin' | 'destination_code' | 'window_start' | 'window_end'>) {
  const q = `Flights from ${a.origin} to ${a.destination_code} on ${a.window_start} through ${a.window_end}`
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=BRL&hl=pt-BR`
}
