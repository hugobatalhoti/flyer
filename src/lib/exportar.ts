import { totalCasal } from './budgets'
import { calcularSaldo, dividir, emReais, formatarData, gastoDaViagem, totalGasto } from './finance'
import { nomePaisSimples } from './pais'
import { guardadoPorPessoa, totalGuardado } from './goals'
import { labels, type Budget, type ChecklistItem, type Destination, type Expense, type Goal, type GoalContribution, type ItineraryItem, type Person, type Settlement, type Trip } from './types'

export type Planilha = { nome: string; colunas: { titulo: string; largura: number; formato?: 'moeda' | 'data' }[]; linhas: (string | number | null)[][] }
export type DadosExportacao = {
  destinos: Destination[]; viagens: Trip[]; gastos: Expense[]; acertos: Settlement[]; orcamentos: Budget[]
  metas: Goal[]; aportes: GoalContribution[]; checklist: ChecklistItem[]; roteiro: ItineraryItem[]
  nomes: Record<Person, string>
}

const sim = (v: boolean) => (v ? 'Sim' : 'Não')
const BRL = 'moeda' as const
const DATA = 'data' as const

/** Monta uma aba para cada área (função pura, testável). Valores monetários seguem em número para o Excel somar. */
export function montarPlanilhas(d: DadosExportacao): Planilha[] {
  const viagem = (id: string | null) => d.viagens.find((v) => v.id === id)?.name ?? ''
  const meta = (id: string) => d.metas.find((m) => m.id === id)?.title ?? ''
  const ordem = <T extends { day: string | null; time: string | null }>(a: T, b: T) => (a.day ?? '9999').localeCompare(b.day ?? '9999') || (a.time ?? '99:99').localeCompare(b.time ?? '99:99')
  return [
    { nome: 'Destinos', colunas: [{ titulo: 'Lugar', largura: 26 }, { titulo: 'País', largura: 18 }, { titulo: 'Status', largura: 14 }, { titulo: 'Época ideal', largura: 20 }, { titulo: 'Orçamento estimado (R$)', largura: 22, formato: BRL }, { titulo: 'Notas', largura: 40 }],
      linhas: d.destinos.map((x) => [x.place, nomePaisSimples(x.country_code), labels.destinationStatus[x.status], x.ideal_season, x.estimated_budget, x.notes]) },
    { nome: 'Viagens', colunas: [{ titulo: 'Viagem', largura: 26 }, { titulo: 'Lugar', largura: 22 }, { titulo: 'País', largura: 16 }, { titulo: 'Ida', largura: 12, formato: DATA }, { titulo: 'Volta', largura: 12, formato: DATA }, { titulo: 'Status', largura: 14 }, { titulo: 'Previsto (R$)', largura: 16, formato: BRL }, { titulo: 'Gasto (R$)', largura: 16, formato: BRL }],
      linhas: d.viagens.map((v) => [v.name, v.place, nomePaisSimples(v.country_code), v.start_date, v.end_date, labels.tripStatus[v.status], v.budget, gastoDaViagem(v, d.gastos.filter((g) => g.trip_id === v.id))]) },
    { nome: 'Gastos', colunas: [{ titulo: 'Viagem', largura: 24 }, { titulo: 'Data', largura: 12, formato: DATA }, { titulo: 'Categoria', largura: 16 }, { titulo: 'Descrição', largura: 32 }, { titulo: 'Valor', largura: 14 }, { titulo: 'Moeda', largura: 8 }, { titulo: 'Cotação', largura: 10 }, { titulo: 'Valor em R$', largura: 14, formato: BRL }, { titulo: 'Pago por', largura: 12 }, { titulo: `Parte ${d.nomes.hugo} (R$)`, largura: 16, formato: BRL }, { titulo: `Parte ${d.nomes.cecilia} (R$)`, largura: 16, formato: BRL }],
      linhas: d.gastos.map((g) => { const p = dividir(g); return [viagem(g.trip_id), g.spent_on, labels.category[g.category], g.description, g.amount, g.currency, g.exchange_rate, emReais(g), d.nomes[g.paid_by], p.hugo, p.cecilia] }) },
    { nome: 'Acerto de contas', colunas: [{ titulo: 'Viagem', largura: 26 }, { titulo: `${d.nomes.hugo} pagou (R$)`, largura: 18, formato: BRL }, { titulo: `${d.nomes.cecilia} pagou (R$)`, largura: 18, formato: BRL }, { titulo: 'Acertos já pagos (R$)', largura: 20, formato: BRL }, { titulo: 'Saldo (R$)', largura: 14, formato: BRL }, { titulo: 'Quem deve', largura: 30 }],
      linhas: d.viagens.map((v) => {
        const gs = d.gastos.filter((g) => g.trip_id === v.id), ac = d.acertos.filter((a) => a.trip_id === v.id), s = calcularSaldo(gs, ac)
        return [v.name, totalGasto(gs.filter((g) => g.paid_by === 'hugo')), totalGasto(gs.filter((g) => g.paid_by === 'cecilia')), ac.reduce((t, a) => t + a.amount, 0), s?.valor ?? 0, s ? `${d.nomes[s.devedor]} deve a ${d.nomes[s.credor]}` : 'Tudo certo']
      }) },
    { nome: 'Orçamentos', colunas: [{ titulo: 'Viagem', largura: 22 }, { titulo: 'Categoria', largura: 14 }, { titulo: 'Tipo', largura: 22 }, { titulo: 'Nome', largura: 26 }, { titulo: 'Total do casal (R$)', largura: 20, formato: BRL }, { titulo: 'Por pessoa (R$)', largura: 16, formato: BRL }, { titulo: 'Qualidade (0 a 10)', largura: 16 }, { titulo: 'Escolhido', largura: 10 }, { titulo: 'Incluso', largura: 40 }, { titulo: 'Prós', largura: 36 }, { titulo: 'Contras', largura: 36 }, { titulo: 'Link', largura: 30 }, { titulo: 'Observações', largura: 30 }],
      linhas: d.orcamentos.map((b) => [viagem(b.trip_id), labels.budgetCategory[b.category], b.kind, b.name, totalCasal(b), totalCasal(b) / 2, b.quality, sim(b.chosen), b.includes.join(', '), b.pros.join(', '), b.cons.join(', '), b.link, b.notes]) },
    { nome: 'Metas do casal', colunas: [{ titulo: 'Meta', largura: 30 }, { titulo: 'Tipo', largura: 20 }, { titulo: 'Viagem', largura: 22 }, { titulo: 'Valor-alvo do casal (R$)', largura: 24, formato: BRL }, { titulo: 'Guardado (R$)', largura: 16, formato: BRL }, { titulo: `${d.nomes.hugo} (R$)`, largura: 14, formato: BRL }, { titulo: `${d.nomes.cecilia} (R$)`, largura: 14, formato: BRL }, { titulo: 'Prazo', largura: 12, formato: DATA }, { titulo: 'Status', largura: 12 }],
      linhas: d.metas.map((m) => { const ap = d.aportes.filter((a) => a.goal_id === m.id), p = guardadoPorPessoa(ap); return [m.title, labels.goalKind[m.kind], viagem(m.trip_id), m.target_amount, totalGuardado(ap), p.hugo, p.cecilia, m.deadline, labels.goalStatus[m.status]] }) },
    { nome: 'Aportes', colunas: [{ titulo: 'Meta', largura: 30 }, { titulo: 'Data', largura: 12, formato: DATA }, { titulo: 'Quem guardou', largura: 14 }, { titulo: 'Valor (R$)', largura: 14, formato: BRL }, { titulo: 'Observação', largura: 36 }],
      linhas: [...d.aportes].sort((a, b) => a.contributed_on.localeCompare(b.contributed_on)).map((a) => [meta(a.goal_id), a.contributed_on, d.nomes[a.person], a.amount, a.note]) },
    { nome: 'Checklist', colunas: [{ titulo: 'Viagem', largura: 24 }, { titulo: 'Dono', largura: 12 }, { titulo: 'Item', largura: 40 }, { titulo: 'Categoria', largura: 22 }, { titulo: 'Concluído', largura: 11 }, { titulo: 'Concluído por', largura: 14 }, { titulo: 'Adicionado por', largura: 14 }],
      linhas: d.checklist.map((c) => [viagem(c.trip_id), d.nomes[c.owner], c.text, c.category ? labels.checklistCategory[c.category] : '', sim(c.done), c.checked_by ? d.nomes[c.checked_by] : '', d.nomes[c.created_by]]) },
    { nome: 'Roteiro', colunas: [{ titulo: 'Viagem', largura: 24 }, { titulo: 'Dia', largura: 12, formato: DATA }, { titulo: 'Horário', largura: 10 }, { titulo: 'Título', largura: 32 }, { titulo: 'Local', largura: 26 }, { titulo: 'Observações', largura: 36 }],
      linhas: [...d.roteiro].sort(ordem).map((i) => [viagem(i.trip_id), i.day ?? 'Ideia (sem dia)', i.time ?? '', i.title, i.place, i.notes]) },
  ]
}

/** Gera o arquivo .xlsx. A biblioteca (exceljs) só é carregada quando a pessoa pede a exportação. */
export async function gerarXlsx(planilhas: Planilha[]): Promise<Blob> {
  const { Workbook } = await import('exceljs')
  const wb = new Workbook()
  wb.creator = 'Flyer'
  for (const p of planilhas) {
    const ws = wb.addWorksheet(p.nome.slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] })
    ws.columns = p.colunas.map((c) => ({ header: c.titulo, width: c.largura, style: c.formato === 'moeda' ? { numFmt: '"R$" #,##0.00' } : {} }))
    ws.getRow(1).font = { bold: true }
    ws.getRow(1).alignment = { vertical: 'middle', wrapText: true }
    for (const l of p.linhas) {
      const row = ws.addRow(l.map((v, i) => (p.colunas[i].formato === 'data' && typeof v === 'string' && v ? new Date(v + 'T12:00:00') : v)))
      p.colunas.forEach((c, i) => { if (c.formato === 'data') row.getCell(i + 1).numFmt = 'dd/mm/yyyy' })
    }
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: p.colunas.length } }
  }
  const buf = await wb.xlsx.writeBuffer()
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function baixarArquivo(nome: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: nome })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export const nomeDaPlanilha = () => `flyer-${new Date().toISOString().slice(0, 10)}.xlsx`
// formatarData fica exportado para quem quiser reutilizar o formato brasileiro
export { formatarData }
