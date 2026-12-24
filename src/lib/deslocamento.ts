import { haversineKm, type Ponto } from './roteiro'

/**
 * Quanto se gasta para rodar no destino: da hospedagem ao primeiro passeio, de um ponto ao outro e de volta.
 * De carro é gasolina; de ônibus ou avião é Uber. Tudo para o casal, arredondado para cima.
 */
export const KM_POR_LITRO = 11
export const GASOLINA = 7
export const combustivel = (km: number) => (km / KM_POR_LITRO) * GASOLINA

/** Uber: usa a tarifa de táxi de Curitiba (bandeirada e km) como teto, porque o preço do app varia com a hora. */
const UBER_BASE = 5.4, UBER_KM = 2.7, UBER_MINIMO = 12
export const uber = (km: number) => Math.max(UBER_MINIMO, UBER_BASE + UBER_KM * km)

const RUA = 1.35 // a rua dá mais volta que a linha reta
const A_PE_KM = 1.2 // até aqui, vão a pé
const LONGE_KM = 100 // passou disso, já é outra base (o traslado é um item do roteiro)
/** Da rodoviária ou do aeroporto até a hospedagem. */
const KM_DA_CHEGADA = 10
export const corridasDeChegadaEVolta = (deCarro: boolean) => (deCarro ? 0 : 2 * uber(KM_DA_CHEGADA))

/** `incluso`: o preço do passeio já conta o transporte, com saída da hospedagem. */
export type Parada = { ponto: Ponto | null; incluso?: boolean }

/** Trechos de um dia, em km de rua, já sem os que se fazem a pé. */
export function trechosDoDia(paradas: Parada[], hospedagem: Ponto): number[] {
  const trechos: number[] = []
  let atual = hospedagem
  const ir = (p: Ponto) => { const km = haversineKm(atual, p) * RUA; if (km > A_PE_KM && km < LONGE_KM) trechos.push(km); atual = p }
  for (const { ponto, incluso } of paradas) {
    if (!ponto) continue
    if (incluso) { ir(hospedagem); atual = hospedagem } else ir(ponto)
  }
  ir(hospedagem)
  return trechos
}

export function custoDoDia(paradas: Parada[], hospedagem: Ponto, deCarro: boolean) {
  const trechos = trechosDoDia(paradas, hospedagem)
  return { km: trechos.reduce((s, k) => s + k, 0), valor: trechos.reduce((s, k) => s + (deCarro ? combustivel(k) : uber(k)), 0) }
}
