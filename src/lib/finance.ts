import { hojeLocal, lerData } from './datas'
import { discretoAtivo } from './privacidade'
import type { Category, Currency, Expense, Person, Settlement, Trip } from './types'

const centavos = (n: number) => Math.round(n * 100) / 100

/** Converte o valor do gasto para reais com a cotação guardada nele. */
export const emReais = (e: Pick<Expense, 'amount' | 'exchange_rate'>) => centavos(e.amount * e.exchange_rate)

/** Divide o gasto em reais. A diferença de centavos fica com a Cecília, então a soma sempre fecha. */
export function dividir(e: Pick<Expense, 'amount' | 'exchange_rate' | 'share_hugo'>) {
  const total = emReais(e)
  const hugo = centavos((total * e.share_hugo) / 100)
  return { hugo, cecilia: centavos(total - hugo), total }
}

export type Saldo = { devedor: Person; credor: Person; valor: number } | null

/** Quem deve quanto a quem, considerando os gastos e os acertos já pagos. */
export function calcularSaldo(gastos: Expense[], acertos: Settlement[] = []): Saldo {
  let hugo = 0 // positivo: Hugo tem a receber
  for (const g of gastos) {
    const { hugo: parte, total } = dividir(g)
    hugo += (g.paid_by === 'hugo' ? total : 0) - parte
  }
  for (const a of acertos) hugo += a.from_person === 'hugo' ? a.amount : -a.amount
  hugo = centavos(hugo)
  if (hugo === 0) return null
  return hugo > 0 ? { devedor: 'cecilia', credor: 'hugo', valor: hugo } : { devedor: 'hugo', credor: 'cecilia', valor: -hugo }
}

export function totalPorCategoria(gastos: Expense[]) {
  const mapa: Partial<Record<Category, number>> = {}
  for (const g of gastos) mapa[g.category] = centavos((mapa[g.category] ?? 0) + emReais(g))
  return mapa
}

export const totalGasto = (gastos: Expense[]) => centavos(gastos.reduce((s, g) => s + emReais(g), 0))

/** Gasto da viagem: soma dos gastos detalhados; se não houver, o valor aproximado das viagens passadas. */
export const gastoDaViagem = (trip: Pick<Trip, 'approx_total'>, gastos: Expense[]) =>
  gastos.length > 0 ? totalGasto(gastos) : (trip.approx_total ?? 0)

export const formatarMoeda = (valor: number, moeda: Currency = 'BRL') => {
  const f = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda, maximumFractionDigits: moeda === 'CLP' || moeda === 'ARS' ? 0 : 2 })
  return discretoAtivo() ? f.format(0).replace(/\d/g, '•') : f.format(valor)
}

export const formatarData = (iso: string | null | undefined) => (iso ? lerData(iso).toLocaleDateString('pt-BR') : '')
/** No localhost, http://localhost:5199/?hoje=2027-01-02 simula outra data (só em desenvolvimento). */
const dataSimulada = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search).get('hoje') : null
export const hojeISO = dataSimulada ? () => dataSimulada : hojeLocal
