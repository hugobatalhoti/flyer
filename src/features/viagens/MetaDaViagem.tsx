import { AnimatedNumber } from '@/components/AnimatedNumber'
import { BedDouble, Bus, Car, CarTaxiFront, Fuel, History, Info, Package, PiggyBank, Plane, ShoppingBag, Target, Ticket, Utensils, Wallet, type LucideIcon } from 'lucide-react'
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
import { PlanoDoMes } from '@/features/metas/PlanoDoMes'
import { totalCasal } from '@/lib/budgets'
import { budgets, goals } from '@/lib/data/store'
import { countTripDays } from '@/lib/datas'
import { formatarData, formatarMoeda } from '@/lib/finance'
import { linhasNaViagem, totalNaViagem, type ChaveCusto } from '@/lib/metaCustos'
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
              <Target className="mt-1 size-5 text-muted-foreground" aria-hidden />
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

type LinhaDaDivisao = { icone: LucideIcon; rotulo: string; detalhe?: string; valor: number }
const ICONE_DO_GASTO: Record<ChaveCusto, LucideIcon> = { alimentacao: Utensils, transporte: CarTaxiFront, passeios: Ticket, compras: ShoppingBag, outros: Wallet }

function GrupoDaDivisao({ titulo, linhas }: { titulo: string; linhas: LinhaDaDivisao[] }) {
  return (
    <section className="mt-5">
      <h3 className="font-medium text-muted-foreground">{titulo}</h3>
      <dl className="mt-3 grid gap-4">
        {linhas.map(({ icone: Icone, rotulo, detalhe, valor }) => (
          <div key={rotulo} className="flex items-center gap-3">
            <dt className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icone className="size-4" aria-hidden /></span>
              <span className="min-w-0"><span className="block font-medium">{rotulo}</span>{detalhe && <span className="block text-xs text-muted-foreground tabular-nums">{detalhe}</span>}</span>
            </dt>
            <dd className="shrink-0 font-medium tabular-nums">{formatarMoeda(valor)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Total da meta; ao passar o mouse ou tocar, mostra a divisão entre antes da viagem e cada gasto previsto. */
function DivisaoDaMeta({ meta, viagem, total }: { meta: Goal; viagem: Trip; total: number }) {
  const [aberto, setAberto] = useState(false)
  const dias = Math.max(1, countTripDays(viagem.start_date, viagem.end_date).dias)
  const custos = meta.planned_costs ?? {}
  const linhas = linhasNaViagem(custos, dias)
  const antes = meta.base_amount ?? meta.target_amount ?? 0
  const escolhidos = budgets.useRows().filter((b) => b.trip_id === viagem.id && b.chosen)
  const passagem = escolhidos.find((b) => b.category === 'passagem')?.kind ?? ''
  const deCarro = passagem.startsWith('Carro')
  // abre "antes da viagem" em passagem e hospedagem só quando os orçamentos escolhidos explicam o valor
  const porTipo = (['passagem', 'hospedagem', 'pacote'] as const).map((c) => ({ c, valor: escolhidos.filter((b) => b.category === c).reduce((s, b) => s + totalCasal(b), 0) })).filter((x) => x.valor > 0)
  const bate = Math.round(porTipo.reduce((s, x) => s + x.valor, 0) * 100) === Math.round(antes * 100)
  const deAntes: LinhaDaDivisao[] = bate && porTipo.length > 0
    ? porTipo.map(({ c, valor }) => c === 'passagem' ? { icone: deCarro ? Car : passagem === 'Ônibus' ? Bus : Plane, rotulo: deCarro ? 'Gasolina da ida e volta' : 'Passagens', valor } : c === 'hospedagem' ? { icone: BedDouble, rotulo: 'Hospedagem', valor } : { icone: Package, rotulo: 'Pacote', valor })
    : [{ icone: Wallet, rotulo: 'Passagem e hospedagem', valor: antes }]
  const la: LinhaDaDivisao[] = linhas.map((l) => ({
    icone: l.chave === 'transporte' && deCarro ? Fuel : ICONE_DO_GASTO[l.chave], valor: l.valor,
    rotulo: l.chave === 'alimentacao' ? 'Comida' : l.chave === 'transporte' ? (deCarro ? 'Gasolina no destino' : passagem ? 'Uber no destino' : 'Transporte no destino') : l.rotulo,
    detalhe: l.detalhe ? `${formatarMoeda(custos[l.chave] ?? 0)} por dia, ${dias} ${dias === 1 ? 'dia' : 'dias'}` : undefined,
  }))
  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <button type="button" onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)} className="flex items-center gap-1 rounded-sm text-left text-xs text-muted-foreground underline decoration-dotted underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-ring/50">
          Total do casal · {formatarMoeda(total / 2)} para cada um<Info className="size-4 shrink-0" aria-hidden /><span className="sr-only">Ver divisão do valor-alvo</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} className="max-h-(--radix-popover-content-available-height) w-96 max-w-[calc(100vw-2rem)] overflow-y-auto p-5 text-sm" onMouseEnter={() => setAberto(true)} onMouseLeave={() => setAberto(false)} onOpenAutoFocus={(e) => e.preventDefault()}>
        <p className="text-base font-semibold">Para onde vai o dinheiro</p>
        <p className="mt-1 text-muted-foreground">Valores para o casal</p>
        <GrupoDaDivisao titulo="Antes da viagem" linhas={deAntes} />
        {la.length > 0 ? <GrupoDaDivisao titulo="Durante a viagem" linhas={la} /> : <p className="mt-5 text-muted-foreground">Ainda sem gastos previstos na viagem. Edite a meta para estimar.</p>}
        <div className="mt-5 flex items-baseline justify-between gap-3 border-t pt-4 font-semibold"><p>Total da meta</p><p className="text-base tabular-nums"><AnimatedNumber valor={total} /></p></div>
        {Math.round((antes + totalNaViagem(custos, dias)) * 100) !== Math.round(total * 100) && <p className="mt-1 text-muted-foreground">O total foi ajustado à mão.</p>}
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
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-2"><Target className="size-5 text-muted-foreground" aria-hidden /><p className="font-medium">Meta do casal</p><SituacaoBadge situacao={situacao} /></div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" onClick={() => setHistorico(true)}><History aria-hidden />Histórico</Button>
              {meta.status === 'ativa' && <Button variant="secondary" onClick={() => setAporte(true)}><PiggyBank aria-hidden />Guardar valor</Button>}
              <MenuMeta meta={meta} aoEditar={() => setEditar(true)} />
            </div>
          </div>
          <ProgressoDaMeta meta={meta} p={p} />
          <div className="flex flex-wrap items-baseline justify-start gap-x-6 gap-y-1 text-sm">
            <p className="font-medium"><TextoProgresso p={p} /></p>
            <DivisaoDaMeta meta={meta} viagem={viagem} total={p.alvo} />
            <p className="text-muted-foreground">
              {meta.deadline ? `Prazo: ${formatarData(meta.deadline)}` : 'Sem prazo'}
              {!(p.financeira && p.plano) && p.mensal > 0 && meta.status === 'ativa' && ` · guardar ${formatarMoeda(p.mensal)} por mês`}
            </p>
          </div>
          {/* a 0,5rem da borda do card; o texto de dentro continua alinhado com o de fora */}
          <PlanoDoMes meta={meta} className="-mx-4 -mb-4" />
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
