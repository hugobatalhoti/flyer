import { custoDoDia } from './deslocamento'
import { ordenarDia } from './itinerary'
import { totalNaViagem } from './metaCustos'
import { pontoDoItem, type Ponto } from './roteiro'
import type { CustosPrevistos, ItineraryItem } from './types'

/** O que o roteiro custa ao casal: passeios, refeições marcadas e deslocamento entre os pontos. Ideias sem dia não contam. */
export function custosDoRoteiro(itens: ItineraryItem[], hospedagem: Ponto | null, deCarro: boolean) {
  const comDia = itens.filter((i) => i.day)
  const soma = (refeicao: boolean) => comDia.filter((i) => !!i.cost_info?.refeicao === refeicao).reduce((s, i) => s + (i.cost_info?.valor ?? 0) * 2, 0)
  // só roteiros vindos da simulação têm o deslocamento contado na meta
  const conta = hospedagem && itens.some((i) => i.seed_key?.startsWith('sim:'))
  const transporte = !conta ? 0 : [...new Set(comDia.map((i) => i.day!))].reduce((s, d) => {
    const { comHorario, semHorario } = ordenarDia(comDia.filter((i) => i.day === d))
    return s + custoDoDia([...comHorario, ...semHorario].map((i) => ({ ponto: pontoDoItem(i), incluso: i.cost_info?.transporteIncluso })), hospedagem, deCarro).valor
  }, 0)
  return { passeios: soma(false), refeicoes: soma(true), transporte }
}
type Custos = ReturnType<typeof custosDoRoteiro>

/** Aplica nos gastos previstos da meta só a diferença entre antes e depois: o que vocês ajustaram à mão continua valendo. */
export function aplicarDiferenca(custos: CustosPrevistos, antes: Custos, depois: Custos, dias: number): { custos: CustosPrevistos; diferenca: number } {
  const c = (n: number) => Math.round(Math.max(0, n) * 100) / 100
  const d = Math.max(1, dias)
  const novo = {
    ...custos,
    passeios: c((custos.passeios ?? 0) + depois.passeios - antes.passeios),
    alimentacao: c((custos.alimentacao ?? 0) + (depois.refeicoes - antes.refeicoes) / d),
    transporte: c((custos.transporte ?? 0) + (depois.transporte - antes.transporte) / d),
  }
  return { custos: novo, diferenca: Math.round((totalNaViagem(novo, dias) - totalNaViagem(custos, dias)) * 100) / 100 }
}
