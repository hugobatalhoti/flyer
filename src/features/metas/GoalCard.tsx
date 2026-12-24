import { AcoesDoCard } from '@/components/AcoesDoCard'
import type { ReactNode } from 'react'
import { TextoTroca } from '@/components/AnimatedText'
import { Archive, CheckCircle2, Clock, PiggyBank, Pencil, TrendingUp } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ProgressoSegmentado } from '@/components/ProgressoSegmentado'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { usePeople } from '@/hooks/use-people'
import { contributions, goals, trips } from '@/lib/data/store'
import { formatarData, formatarMoeda, hojeISO } from '@/lib/finance'
import { guardadoPorPessoa, percentual, progressoQuantidade, rotuloSituacao, situacaoFinanceira, situacaoQuantidade, totalGuardado, valorMensalNecessario, type Situacao } from '@/lib/goals'
import type { Goal } from '@/lib/types'
import { CapaDaMeta } from '@/features/destinos/CapasLigadas'
import { ContributionFormDialog } from './ContributionForm'
import { GoalFormDialog } from './GoalForm'
import { ListaAportes } from './ListaAportes'
import { planoMensal } from '@/lib/planoMensal'
import { PlanoDoMes } from './PlanoDoMes'
import { MenuMeta } from './MenuMeta'

const iconeSituacao = { concluida: CheckCircle2, no_ritmo: TrendingUp, atrasada: Clock }
const varianteSituacao = { concluida: 'success', no_ritmo: 'info', atrasada: 'warning' } as const

/** Situação da meta: só "concluída" e "atrasada" viram selo (sempre com ícone e texto). "No ritmo" não ganha destaque: aparece como linha de texto. */
export function SituacaoBadge({ situacao }: { situacao: Situacao }) {
  if (situacao === 'no_ritmo') return null
  const Icone = iconeSituacao[situacao]
  return <Badge variant={varianteSituacao[situacao]}><Icone aria-hidden /><TextoTroca texto={rotuloSituacao[situacao]} /></Badge>
}

/** Dados calculados de uma meta (usados no cartão, na viagem e na Visão geral). */
export function useGoalProgress(meta: Goal) {
  const todosAportes = contributions.useRows()
  const viagens = trips.useRows()
  const hoje = hojeISO()
  const aportes = todosAportes.filter((a) => a.goal_id === meta.id).sort((a, b) => b.contributed_on.localeCompare(a.contributed_on))
  if (meta.kind === 'quantidade') {
    const q = progressoQuantidade(meta, viagens)
    return { financeira: false as const, aportes, atual: q.atual, alvo: q.alvo, pct: q.pct, situacao: situacaoQuantidade(meta, viagens, hoje), texto: `${q.atual} de ${q.alvo}`, viagens: q.viagens, mensal: 0, porPessoa: { hugo: 0, cecilia: 0 } }
  }
  const alvo = meta.target_amount ?? 0
  const atual = totalGuardado(aportes)
  const pct = percentual(atual, alvo)
  // Com plano mensal, "atrasada" é quando há dinheiro de um mês anterior acumulado
  const plano = planoMensal(meta, aportes, hoje, viagens.find((v) => v.id === meta.trip_id))
  const situacao: Situacao = plano && atual < alvo ? (plano.acumulado > 0 ? 'atrasada' : 'no_ritmo') : situacaoFinanceira(meta, aportes, hoje)
  return { financeira: true as const, aportes, atual, alvo, pct, situacao, plano, texto: `${formatarMoeda(atual)} de ${formatarMoeda(alvo)} (${pct}%)`, viagens: [], mensal: valorMensalNecessario(alvo, atual, meta.deadline, hoje), porPessoa: guardadoPorPessoa(aportes) }
}

/** "R$ 100 de R$ 1.162 (9%)" com os números animados; metas de quantidade usam o texto simples. */
export function TextoProgresso({ p }: { p: ReturnType<typeof useGoalProgress> }) {
  if (!p.financeira) return <>{p.texto}</>
  return <><span className="whitespace-nowrap"><AnimatedNumber valor={p.atual} /></span> de <span className="whitespace-nowrap"><AnimatedNumber valor={p.alvo} /></span> <span className="whitespace-nowrap">(<AnimatedNumber valor={p.pct} formato="percentual" />)</span></>
}

/** Progresso da meta: segmentado por pessoa nas financeiras; simples nas de quantidade. */
/** Barra segmentada da meta, sem legenda de cores: cada trecho tem um Tooltip com o nome e o valor. */
export function ProgressoDaMeta({ meta, p }: { meta: Goal; p: ReturnType<typeof useGoalProgress> }) {
  const pessoas = usePeople()
  if (!p.financeira) return <Progress value={p.pct} aria-label={`Progresso de ${meta.title}`} />
  return (
    <ProgressoSegmentado rotulo={`Progresso de ${meta.title}`} alvo={p.alvo} segmentos={[{ person: 'hugo', valor: p.porPessoa.hugo }, { person: 'cecilia', valor: p.porPessoa.cecilia }]} dica={(s) => `${pessoas[s.person]}: ${formatarMoeda(s.valor)}`} />
  )
}

export function GoalCard({ meta, alca }: { meta: Goal; alca?: ReactNode }) {
  const p = useGoalProgress(meta)
  const [aporte, setAporte] = useState(false)
  const [editar, setEditar] = useState(false)
  const [detalhes, setDetalhes] = useState(false)
  const status = meta.status === 'concluida' ? 'concluida' : p.situacao
  const podeGuardar = p.financeira && meta.status === 'ativa'
  return (
    <Card className="group/meta h-full gap-0 md:flex-row py-0 md:min-h-[21rem]">
      <div className="shrink-0 p-2 pr-0 max-md:hidden md:w-[42%] md:max-w-96"><CapaDaMeta meta={meta} tamanho="card" zoom={false} className="h-full min-h-24 w-full rounded-dentro" alt="" /></div>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-2 md:pt-4 md:pl-4">
      <CardHeader className="px-0 max-md:flex max-md:items-center max-md:gap-4">
        <CapaDaMeta meta={meta} tamanho="card" zoom={false} className="aspect-square w-24 shrink-0 rounded-dentro md:hidden" alt="" />
        <div className="grid min-w-0 flex-1 gap-2">
        <div className="flex items-start gap-2">
          <div className="grid min-w-0 flex-1 gap-1">
            <p className="text-xs font-medium text-muted-foreground">{meta.kind === 'quantidade' ? 'Meta do casal · quantidade' : 'Meta do casal'}</p>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{meta.title}</CardTitle>
              <SituacaoBadge situacao={status} />
              {meta.status === 'arquivada' && <Badge variant="outline"><Archive aria-hidden />Arquivada</Badge>}
            </div>
          </div>
          <div className="-mt-2 flex shrink-0 items-center">{alca}<MenuMeta meta={meta} aoEditar={() => setEditar(true)} /></div>
        </div>
        <CardDescription>
          {meta.kind === 'quantidade' ? `Viagens de ${meta.year}` : meta.deadline ? `Prazo: ${formatarData(meta.deadline)}` : 'Sem prazo'}
        </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 px-0">
        <ProgressoDaMeta meta={meta} p={p} />
        <div>
          <p className="text-sm font-medium"><TextoProgresso p={p} /></p>
          {p.financeira && <p className="text-xs text-muted-foreground">Total do casal · {formatarMoeda(p.alvo / 2)} para cada um</p>}
        </div>
        {p.financeira && p.plano && <PlanoDoMes meta={meta} className="p-3" semDestaque={podeGuardar} />}
        {p.financeira && !p.plano && meta.status === 'ativa' && p.mensal > 0 && meta.deadline && (status === 'atrasada'
          ? <p className="flex items-center gap-2 text-sm font-medium text-warning"><Clock className="size-4" aria-hidden />Atrasada: Guardar {formatarMoeda(p.mensal)} por mês para chegar a tempo.</p>
          : <p className="text-sm text-muted-foreground">Guardar {formatarMoeda(p.mensal)} por mês para chegar a tempo.</p>)}
        <AcoesDoCard>
          {meta.trip_id && <Button variant="outline" asChild><Link to={`/viagens/${meta.trip_id}`}>Ver viagem</Link></Button>}
          <Button variant={podeGuardar ? 'outline' : 'default'} onClick={() => setDetalhes(true)}>Detalhes</Button>
          {podeGuardar && <Button onClick={() => setAporte(true)}><PiggyBank aria-hidden />Guardar valor</Button>}
        </AcoesDoCard>
      </CardContent>
      </div>
      <ContributionFormDialog aberto={aporte} aoMudar={setAporte} meta={meta} />
      <GoalFormDialog aberto={editar} aoMudar={setEditar} meta={meta} />
      <GoalDetails meta={meta} aberto={detalhes} aoMudar={setDetalhes} aoEditar={() => (setDetalhes(false), setEditar(true))} />
    </Card>
  )
}

function GoalDetails({ meta, aberto, aoMudar, aoEditar }: { meta: Goal; aberto: boolean; aoMudar: (a: boolean) => void; aoEditar: () => void }) {
  const p = useGoalProgress(meta)
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo={meta.title} descricao={p.texto} largo compacto>
      <div className="grid gap-6">
        <ProgressoDaMeta meta={meta} p={p} />
        {p.financeira ? (
          <ListaAportes meta={meta} aportes={p.aportes} />
        ) : (
          <div>
            <p className="mb-2 text-sm text-muted-foreground">Viagens contadas (reservadas ou concluídas em {meta.year}):</p>
            {p.viagens.length === 0 ? <p className="text-sm">Nenhuma ainda.</p> : <ul className="grid gap-1 text-sm">{p.viagens.map((v) => <li key={v.id}>{v.name} · {formatarData(v.start_date)}</li>)}</ul>}
          </div>
        )}
      </div>
      <RodapeForm className="mt-2 justify-start py-2">
        <Button variant="outline" onClick={aoEditar}><Pencil aria-hidden />Editar meta</Button>
        {meta.status === 'concluida' && <Button variant="outline" onClick={() => (goals.update(meta.id, { status: 'arquivada' }), aoMudar(false))}><Archive aria-hidden />Arquivar</Button>}
        {meta.status === 'arquivada' && <Button variant="outline" onClick={() => goals.update(meta.id, { status: 'concluida' })}>Desarquivar</Button>}
      </RodapeForm>
    </ResponsiveDialog>
  )
}
