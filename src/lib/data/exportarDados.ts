import { toast } from 'sonner'
import { baixarArquivo, gerarXlsx, montarPlanilhas, nomeDaPlanilha } from '../exportar'
import { budgets, checklist, contributions, destinations, expenses, goals, itinerary, profiles, settlements, trips } from './store'

/** Exporta tudo para uma planilha .xlsx (uma aba por área). */
export async function exportarPlanilha() {
  const nome = (p: 'hugo' | 'cecilia', pad: string) => profiles.all().find((x) => x.person === p)?.name ?? pad
  const id = toast.loading('Gerando a planilha…')
  try {
    const blob = await gerarXlsx(montarPlanilhas({
      destinos: destinations.all(), viagens: trips.all(), gastos: expenses.all(), acertos: settlements.all(), orcamentos: budgets.all(), metas: goals.all(),
      aportes: contributions.all(), checklist: checklist.all(), roteiro: itinerary.all(), nomes: { hugo: nome('hugo', 'Hugo'), cecilia: nome('cecilia', 'Cecília') },
    }))
    baixarArquivo(nomeDaPlanilha(), blob)
    toast.success('Planilha gerada.', { id, description: 'O arquivo .xlsx foi baixado, com uma aba para cada área.' })
  } catch (e) {
    toast.error('Não consegui gerar a planilha.', { id, description: e instanceof Error ? e.message : undefined })
  }
}
