import { somarDias } from './datas'
import type { PriceLog, PriceWatch } from './types'

/** Preços das datas do próprio alerta, do mais antigo ao mais novo. */
export const historicoDoAlerta = (logs: PriceLog[], watchId: string) =>
  logs.filter((l) => l.watch_id === watchId && !l.departure_on).sort((a, b) => a.observed_on.localeCompare(b.observed_on))

/** Meta atingida: o preço mais recente registrado é igual ou menor que o alvo. */
export const metaAtingida = (historico: PriceLog[], alvo: number) => {
  const ultimo = historico.at(-1)
  return !!ultimo && ultimo.price <= alvo
}

/** O menor preço entre as datas do alerta e os dias próximos, usando a consulta mais recente de cada data (até 14 dias). */
export function melhorData(logs: PriceLog[], a: Pick<PriceWatch, 'id' | 'window_start' | 'window_end'>, hoje: string) {
  const limite = somarDias(hoje, -14), porData = new Map<string, PriceLog>()
  for (const l of logs) {
    const ida = l.departure_on ?? a.window_start
    if (l.watch_id === a.id && l.observed_on >= limite && ida > hoje && l.observed_on >= (porData.get(ida)?.observed_on ?? '')) porData.set(ida, l)
  }
  if (porData.size < 2) return null // ainda não há com o que comparar
  const [ida, l] = [...porData].sort((x, y) => x[1].price - y[1].price || Number(!!x[1].departure_on) - Number(!!y[1].departure_on))[0]
  return { ida, volta: l.return_on ?? a.window_end, preco: l.price, dasDatas: !l.departure_on }
}

/** Abre a busca do Google Voos já preenchida. */
export function linkGoogleVoos(a: Pick<PriceWatch, 'origin' | 'destination_code' | 'window_start' | 'window_end'>) {
  const de = a.origin.replace(',', ' or '), para = a.destination_code.replace(',', ' or ')
  const q = `Flights from ${de} to ${para} on ${a.window_start} through ${a.window_end} for 2 adults`
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=BRL&hl=pt-BR`
}
