import { dividir, emReais, formatarData, gastoDaViagem } from './finance'
import { nomePaisSimples } from './pais'
import { labels, type Destination, type Expense, type Trip } from './types'

const num = (n: number) => String(n).replace('.', ',')
const cel = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
const tabela = (linhas: (string | number)[][]) => linhas.map((l) => l.map(cel).join(';')).join('\r\n')

export const gastosParaCsv = (gastos: Expense[], viagens: Trip[], nomes: { hugo: string; cecilia: string }) =>
  tabela([
    ['Viagem', 'Data', 'Categoria', 'Descrição', 'Valor', 'Moeda', 'Cotação', 'Valor em R$', 'Pago por', `Parte ${nomes.hugo} R$`, `Parte ${nomes.cecilia} R$`],
    ...gastos.map((g) => {
      const p = dividir(g)
      return [viagens.find((v) => v.id === g.trip_id)?.name ?? '', formatarData(g.spent_on), labels.category[g.category], g.description, num(g.amount), g.currency, num(g.exchange_rate), num(emReais(g)), nomes[g.paid_by], num(p.hugo), num(p.cecilia)]
    }),
  ])

export const viagensParaCsv = (viagens: Trip[], gastos: Expense[]) =>
  tabela([
    ['Viagem', 'Lugar', 'País', 'Ida', 'Volta', 'Status', 'Orçamento R$', 'Gasto R$'],
    ...viagens.map((v) => [v.name, v.place, nomePaisSimples(v.country_code), formatarData(v.start_date), formatarData(v.end_date), labels.tripStatus[v.status], num(v.budget), num(gastoDaViagem(v, gastos.filter((g) => g.trip_id === v.id)))]),
  ])

export const destinosParaCsv = (destinos: Destination[]) =>
  tabela([
    ['Lugar', 'País', 'Latitude', 'Longitude', 'Status', 'Época ideal', 'Orçamento R$', 'Notas'],
    ...destinos.map((d) => [d.place, nomePaisSimples(d.country_code), d.latitude ?? '', d.longitude ?? '', labels.destinationStatus[d.status], d.ideal_season, d.estimated_budget == null ? '' : num(d.estimated_budget), d.notes]),
  ])

/** Baixa o CSV (com BOM, para o Excel abrir os acentos certinho). */
export function baixarCsv(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + conteudo], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: nome })
  a.click()
  URL.revokeObjectURL(url)
}
