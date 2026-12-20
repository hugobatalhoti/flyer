import { PESSOAS } from './budgets'
import { countTripDays } from './datas'
import { formatarMoeda } from './finance'
import type { CustosPrevistos } from './types'

export type ChaveCusto = keyof CustosPrevistos
export type CategoriaCusto = { chave: ChaveCusto; rotulo: string; porDia: boolean; opcoes: number[] }

/** Gastos previstos na viagem. "Por dia" vale para o casal e é multiplicado pelos dias da viagem. */
export const categoriasCusto: CategoriaCusto[] = [
  { chave: 'alimentacao', rotulo: 'Alimentação', porDia: true, opcoes: [80, 120, 160, 200, 300, 400] },
  { chave: 'transporte', rotulo: 'Transporte local', porDia: true, opcoes: [20, 40, 60, 100, 150, 200] },
  { chave: 'passeios', rotulo: 'Passeios e ingressos', porDia: false, opcoes: [0, 100, 200, 400, 600, 1000] },
  { chave: 'compras', rotulo: 'Lembrancinhas e compras', porDia: false, opcoes: [0, 100, 200, 300, 500, 1000] },
  { chave: 'outros', rotulo: 'Outros', porDia: false, opcoes: [0, 100, 200, 300, 500, 1000] },
]

const centavos = (n: number) => Math.round(n * 100) / 100

/** Quanto cada categoria custa na viagem inteira. */
export function custoDaCategoria(c: CategoriaCusto, custos: CustosPrevistos, dias: number): number {
  const v = custos[c.chave] ?? 0
  return centavos(c.porDia ? v * Math.max(1, dias) : v)
}
export function totalNaViagem(custos: CustosPrevistos, dias: number): number {
  return centavos(categoriasCusto.reduce((s, c) => s + custoDaCategoria(c, custos, dias), 0))
}
export const totalDaMeta = (antes: number, custos: CustosPrevistos, dias: number) => centavos(antes + totalNaViagem(custos, dias))

/** "R$ 160 x 4 dias = R$ 640" */
export function textoPorDia(valorDia: number, dias: number): string {
  const d = Math.max(1, dias)
  return `${formatarMoeda(valorDia)} x ${d} ${d === 1 ? 'dia' : 'dias'} = ${formatarMoeda(valorDia * d)}`
}

/** Com "informar por pessoa", o que foi digitado vale por pessoa: o valor do casal é o dobro. */
export const paraCasal = (valor: number, porPessoa: boolean) => centavos(porPessoa ? valor * PESSOAS : valor)

/** Dias da viagem para o cálculo por dia (sem datas: 1 dia). */
export const diasParaCusto = (inicio?: string | null, fim?: string | null) => Math.max(1, inicio ? countTripDays(inicio, fim).dias : 1)

/**
 * Total final da meta. Se a pessoa digitou o total à mão, vale o digitado; "Usar valor calculado" limpa o manual.
 * Devolve também se o total está diferente da soma calculada.
 */
export function resolverTotal(calculado: number, manual: number | null) {
  const total = manual ?? calculado
  return { total, manual: manual != null && centavos(manual) !== centavos(calculado) }
}

/** Itens com valor, para o resumo e para o Popover do card da meta. */
export function linhasNaViagem(custos: CustosPrevistos, dias: number) {
  return categoriasCusto.map((c) => ({ chave: c.chave, rotulo: c.rotulo, valor: custoDaCategoria(c, custos, dias), detalhe: c.porDia && (custos[c.chave] ?? 0) > 0 ? textoPorDia(custos[c.chave]!, dias) : null })).filter((l) => l.valor > 0)
}
