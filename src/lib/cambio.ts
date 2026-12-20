import type { Currency } from './types'

// API gratuita, sem chave, que aceita CLP, USD, EUR, ARS e BRL. O segundo endereço é o espelho de reserva.
const hosts = [
  'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies',
  'https://latest.currency-api.pages.dev/v1/currencies',
]

/** Converte um valor usando a cotação (1 unidade da moeda = X reais). */
export const converter = (valor: number, cotacao: number) => Math.round(valor * cotacao * 100) / 100

/** Quanto vale 1 unidade da moeda em reais. */
export async function buscarCotacao(moeda: Currency): Promise<number> {
  if (moeda === 'BRL') return 1
  const m = moeda.toLowerCase()
  let ultimo: unknown
  for (const host of hosts) {
    try {
      const r = await fetch(`${host}/${m}.json`)
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const taxa = (await r.json())?.[m]?.brl
      if (typeof taxa !== 'number' || !(taxa > 0)) throw new Error('Cotação inválida')
      return taxa
    } catch (e) {
      ultimo = e
    }
  }
  throw ultimo instanceof Error ? ultimo : new Error('Falha ao buscar a cotação')
}
