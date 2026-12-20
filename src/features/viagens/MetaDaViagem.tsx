import { AnimatedNumber } from '@/components/AnimatedNumber'
import { History, Info, PiggyBank, Target } from 'lucide-react'
import { useState } from 'react'
import { ResponsiveDialog } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ContributionFormDialog } from '@/features/metas/ContributionForm'
import { ProgressoDaMeta, SituacaoBadge, TextoProgresso, useGoalProgress } from '@/features/metas/GoalCard'
import { GoalFormDialog } from '@/features/metas/GoalForm'
import { ListaAportes } from '@/features/metas/ListaAportes'
import { MenuMeta } from '@/features/metas/MenuMeta'
import { goals } from '@/lib/data/store'
import { countTripDays } from '@/lib/datas'
import { formatarData, formatarMoeda } from '@/lib/finance'
import { linhasNaViagem, totalNaViagem } from '@/lib/metaCustos'
import type { Goal, Trip } from '@/lib/types'

/** Card fixo da meta da viagem: aparece logo abaixo do título, em todas as abas. */
export function MetaDaViagem({ viagem }: { viagem: Trip }) {
  const meta = goals.useRows().find((g) => g.kind === 'financeira_viagem' && g.trip_id === viagem.id && g.status !== 'arquivada')
  const sugerido = viagem.budget // soma dos orçamentos escolhidos
  const [definir, setDefinir] = useState(false)

  if (!meta) {
    return (
      <>
        <Card className="mb-4">
          <CardContent className="flex flex-wrap items-center justify-start gap-x-6 gap-y-3">
            <div className="flex items-start gap-3">
              <Target className="mt-0.5 size-5 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">Meta do casal para a viagem</p>
                <p className="text-sm text-muted-foreground">{sugerido > 0 ? `Valor-alvo sugerido: ${formatarMoeda(sugerido)}, a soma dos orçamentos escolhidos.` : 'Escolha orçamentos na aba Orçamento para sugerir o valor-alvo.'}</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => setDefinir(true)}>Definir meta</Button>
          </CardContent>
        </Card>
        <GoalFormDialog aberto={definir} aoMudar={setDefinir} tripId={viagem.id} />
      </>
    )
  }
  return <Cartao meta={meta} viagem={viagem} />
}

/** Total da meta; ao passar o mouse ou tocar, mostra a divisão entre antes da viagem e cada gasto previsto. */
function DivisaoDaMeta({ meta, viagem, total }: { meta: Goal; viagem: Trip; total: number }) {
  const [aberto, setAberto] = useState(false)
  const dias = Math.max(1, countTripDays(viagem.start_date, viagem.end_date).dias)
  const custos = meta.planned_costs ?? {}
  const linhas = linhasNaViagem(custos, dias)
  const antes = meta.base_amount ?? meta.target_amount ?? 0
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button type="button" onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)} className="flex items-center gap-1 rounded-sm text-left text-xs text-muted-foreground underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Total do casal · {formatarMoeda(total / 2)} para cada um<Info className="size-3.5 shrink-0" aria-hidden /><span className="sr-only">Ver divisão do valor-alvo</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 max-w-[calc(100vw-2rem)] text-sm" onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)} onOpenAutoFocus={(e) => e.preventDefault()}>
        <p className="mb-2 font-medium">Divisão do valor-alvo</p>
        <dl className="grid gap-1.5">
          <div className="flex justify-between gap-3"><dt>Antes da viagem</dt><dd className="font-medium"><AnimatedNumber valor={antes} /></dd></div>
          {linhas.map((l) => (
            <div key={l.chave} className="flex justify-between gap-3"><dt className="min-w-0">{l.rotulo}{l.detalhe && <span className="block text-xs text-muted-foreground">{l.detalhe}</span>}</dt><dd className="shrink-0 font-medium">{formatarMoeda(l.valor)}</dd></div>
          ))}
          {linhas.length === 0 && <p className="text-xs text-muted-foreground">Ainda sem gastos previstos na viagem. Edite a meta para estimar.</p>}
          <div className="mt-1 flex justify-between gap-3 border-t pt-2 font-semibold"><dt>Total da meta</dt><dd><AnimatedNumber valor={total} /></dd></div>
          {Math.round((antes + totalNaViagem(custos, dias)) * 100) !== Math.round(total * 100) && <p className="text-xs text-muted-foreground">O total foi ajustado à mão.</p>}
        </dl>
      </PopoverContent>
    </Popover>
  )
}

function Cartao({ meta, viagem }: { meta: Goal; viagem: Trip }) {
  const p = useGoalProgress(meta)
  const [aporte, setAporte] = useState(false)
  const [historico, setHistorico] = useState(false)
  const [editar, setEditar] = useState(false)
  const situacao = meta.status === 'concluida' ? 'concluida' : p.situacao
  return (
    <>
      <Card className="mb-4" aria-label="Meta do casal para a viagem">
        <CardContent className="grid gap-3">
          <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2"><Target className="size-5 text-muted-foreground" aria-hidden /><p className="font-medium">Meta do casal</p><SituacaoBadge situacao={situacao} /></div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" onClick={() => setHistorico(true)}><History aria-hidden />Histórico</Button>
              {meta.status === 'ativa' && <Button variant="secondary" onClick={() => setAporte(true)}><PiggyBank aria-hidden />Guardar valor</Button>}
              <MenuMeta meta={meta} aoEditar={() => setEditar(true)} />
            </div>
          </div>
          <ProgressoDaMeta meta={meta} p={p} />
          <div className="flex flex-wrap items-baseline justify-start gap-x-6 gap-y-1 text-sm">
            <div>
              <p className="font-medium"><TextoProgresso p={p} /></p>
              <DivisaoDaMeta meta={meta} viagem={viagem} total={p.alvo} />
            </div>
            <p className="text-muted-foreground">
              {meta.deadline ? `Prazo: ${formatarData(meta.deadline)}` : 'Sem prazo'}
              {p.mensal > 0 && meta.status === 'ativa' && ` · guardar ${formatarMoeda(p.mensal)} por mês`}
            </p>
          </div>
        </CardContent>
      </Card>
      <ContributionFormDialog aberto={aporte} aoMudar={setAporte} meta={meta} />
      <GoalFormDialog aberto={editar} aoMudar={setEditar} meta={meta} />
      <ResponsiveDialog aberto={historico} aoMudar={setHistorico} titulo="Histórico de aportes" descricao={meta.title}>
        <div className="pb-6"><ListaAportes meta={meta} aportes={p.aportes} /></div>
      </ResponsiveDialog>
    </>
  )
}
