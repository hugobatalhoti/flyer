import { Activity, ArrowRight, CalendarDays, Clock, ListChecks, Luggage, Receipt, Target } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { TextoProgresso } from '@/features/metas/GoalCard'
import { PlanoDoMes } from '@/features/metas/PlanoDoMes'
import { Link } from 'react-router-dom'
import { CardRecolhivel } from '@/components/CardRecolhivel'
import { Flag, nomePais } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { ProgressoSegmentado } from '@/components/ProgressoSegmentado'
import { Carregavel } from '@/components/States'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { RegistrarGasto } from '@/features/gastos/RegistrarGasto'
import { ProgressoDaMeta, SituacaoBadge, useGoalProgress } from '@/features/metas/GoalCard'
import { MetasArrastaveis } from '@/features/metas/MetasArrastaveis'
import { usePeople } from '@/hooks/use-people'
import { useAuth } from '@/lib/auth'
import { atividadeRecente, LIMITE_ATIVIDADES } from '@/lib/atividade'
import { ordenarItens, progressoGeral } from '@/lib/checklist'
import { rotuloDaViagem } from '@/lib/destinos'
import { checklist, contributions, destinations, expenses, goals, settlements, trips } from '@/lib/data/store'
import { FatosDaViagem } from '@/features/viagens/FatosDaViagem'
import { CapaDaMeta, CapaDaViagem } from '@/features/destinos/CapasLigadas'
import { calcularSaldo, formatarData, formatarMoeda, hojeISO, totalGasto } from '@/lib/finance'
import { ordenarMetas } from '@/lib/goals'
import { diasAte } from '@/lib/notificacoes'
import { tempoRelativo } from '@/lib/notificacoes'
import { proximaViagem } from '@/lib/trips'
import type { Goal } from '@/lib/types'

const entrada = (i: number) => ({ '--i': i }) as React.CSSProperties

/** Seção de um card: padding confortável; as seções vêm separadas por <Separator />. */
function Secao({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>
}
/** Começa e termina alinhada com as informações da <Secao>, sem encostar na foto. */
const DivisoriaAlinhada = () => <div className="px-5 sm:px-6"><Separator /></div>
function Titulo({ icone: Icone, children }: { icone: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; children: React.ReactNode }) {
  return <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Icone className="size-4" aria-hidden />{children}</h2>
}
/** Dado em destaque com a legenda colada, tudo alinhado à esquerda: "96 dias para a viagem". */
function Dado({ valor, legenda, className = '' }: { valor: React.ReactNode; legenda: string; className?: string }) {
  return (
    <div className={`flex flex-wrap items-baseline gap-x-3 gap-y-0 ${className}`}>
      <p className="text-3xl font-semibold tracking-tight whitespace-nowrap tabular-nums">{valor}</p>
      <p className="text-sm text-muted-foreground">{legenda}</p>
    </div>
  )
}

function MetaResumo({ meta, alca }: { meta: Goal; alca: React.ReactNode }) {
  const p = useGoalProgress(meta)
  const status = meta.status === 'concluida' ? 'concluida' : p.situacao
  return (
    <Card className="@container h-full gap-0 p-2" data-testid="meta-resumo">
      {/* Foto a 0,5rem da borda, com raio calculado. No card largo ela preenche a altura toda; no estreito, fica ao lado do título (quadrada no celular). */}
      <div className="grid flex-1 grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-2 gap-y-3 @[44rem]:grid-rows-[auto_1fr] @[44rem]:content-stretch @[44rem]:items-start">
        <div className="relative aspect-square w-24 @md:aspect-[3/2] @md:w-44 @[44rem]:row-span-2 @[44rem]:aspect-auto @[44rem]:h-full @[44rem]:min-h-40 @[44rem]:w-64"><CapaDaMeta meta={meta} tamanho="card" zoom={false} className="absolute inset-0 rounded-dentro" alt="" /></div>
        <div className="flex min-w-0 items-start gap-2 pl-3 @[44rem]:pt-2">
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="min-w-0 font-medium">{meta.title}</h3><SituacaoBadge situacao={status} /></div>
            <p className="text-sm text-muted-foreground">{meta.deadline ? `Prazo: ${formatarData(meta.deadline)}` : 'Sem prazo'}</p>
          </div>
          {alca}
        </div>
        <div className="col-span-2 flex min-w-0 flex-col gap-3 self-stretch @[44rem]:col-span-1 @[44rem]:col-start-2">
          <div className="grid gap-3 px-3 last:pb-3">
            <p className="text-sm font-medium tabular-nums"><TextoProgresso p={p} /></p>
            <ProgressoDaMeta meta={meta} p={p} />
          </div>
          <PlanoDoMes meta={meta} className="mt-auto p-3" />
        </div>
      </div>
    </Card>
  )
}

export function VisaoGeralPage() {
  const { nome } = useAuth()
  const pessoas = usePeople()
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const acertos = settlements.useRows()
  const todasMetas = goals.useRows()
  const aportes = contributions.useRows()
  const itens = checklist.useRows()
  const metas = ordenarMetas(todasMetas).filter((g) => g.status === 'ativa').slice(0, 4)
  const hoje = hojeISO()
  const proxima = proximaViagem(viagens, hoje)
  const saldo = calcularSaldo(gastos, acertos)
  const dias = proxima ? Math.max(0, diasAte(proxima.start_date, hoje)) : 0
  const metaDaViagem = proxima ? todasMetas.find((g) => g.kind === 'financeira_viagem' && g.trip_id === proxima.id && g.status !== 'arquivada') : undefined
  const progMeta = useGoalProgress(metaDaViagem ?? ({ kind: 'financeira_geral', target_amount: 0, id: '', status: 'ativa' } as unknown as Goal))
  const itensViagem = proxima ? itens.filter((i) => i.trip_id === proxima.id) : []
  const g = progressoGeral(itensViagem)
  const pendentes = ordenarItens(itensViagem).filter((i) => !i.done).slice(0, 5)
  const atividade = atividadeRecente({ expenses: gastos, contributions: aportes, checklist: itens, goals: todasMetas, trips: viagens, nomes: pessoas, moeda: formatarMoeda })

  return (
    <>
      <PageHeader semFolga titulo={`Olá, ${nome || 'vocês'}`} acao={<RegistrarGasto tripId={proxima?.id} />} />
      <Carregavel>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="entrada gap-0 overflow-hidden py-0 lg:col-span-2" style={entrada(0)}>
            {proxima ? (<div className="grid lg:grid-cols-[minmax(16rem,24rem)_minmax(0,1fr)]">
              <div className="p-2 lg:pr-0"><CapaDaViagem viagem={proxima} tamanho="banner" prioridade zoom={false} className="h-36 w-full rounded-dentro sm:h-40 lg:h-full lg:min-h-64" /></div>
              <div className="min-w-0">
              <Secao>
                <Titulo icone={Luggage}>Próxima viagem</Titulo>
                <div className="mt-3 flex items-center gap-3"><Flag code={proxima.country_code} className="h-6 w-8" /><div><CardTitle className="text-xl">{proxima.name}</CardTitle><p className="text-sm text-muted-foreground">{rotuloDaViagem(proxima, destinations.all())} · {nomePais(proxima.country_code)}</p></div></div>
                <p className="mt-2 flex items-center gap-2 text-sm"><CalendarDays className="size-4 text-muted-foreground" aria-hidden />{formatarData(proxima.start_date)} a {formatarData(proxima.end_date)}</p>
                <FatosDaViagem viagem={proxima} className="mt-3" />
              </Secao>
              <DivisoriaAlinhada />
              <Secao>
                <div className="grid justify-items-start gap-4 md:flex md:flex-wrap md:items-center md:gap-x-8 md:gap-y-4">
                  <Dado valor={<AnimatedNumber valor={dias > 0 ? dias : 0} formato="inteiro" />} legenda={dias === 0 ? 'começa hoje ou já começou' : dias === 1 ? 'dia para a viagem' : 'dias para a viagem'} />
                  {proxima.budget > 0 ? (<>
                    <div aria-hidden className="h-px w-full max-w-xs bg-border md:h-10 md:w-px md:max-w-none" />
                    <Dado valor={<AnimatedNumber valor={proxima.budget} />} legenda="orçamento previsto" />
                    {metaDaViagem && <><div aria-hidden className="h-px w-full max-w-xs bg-border max-2xl:hidden md:h-10 md:w-px md:max-w-none" /><Dado className="max-2xl:hidden" valor={<AnimatedNumber valor={progMeta.atual} />} legenda={`guardado, de ${formatarMoeda(progMeta.alvo)}`} /></>}
                  </>) : metaDaViagem && (<>
                    <div aria-hidden className="h-px w-full max-w-xs bg-border md:h-10 md:w-px md:max-w-none" />
                    <Dado valor={<AnimatedNumber valor={progMeta.atual} />} legenda={`guardado, de ${formatarMoeda(progMeta.alvo)}`} />
                    <div aria-hidden className="h-px w-full max-w-xs bg-border md:h-10 md:w-px md:max-w-none" />
                    <Dado valor={<AnimatedNumber valor={Math.max(0, progMeta.alvo - progMeta.atual)} />} legenda="falta guardar" />
                  </>)}
                </div>
              </Secao>
              <DivisoriaAlinhada />
              <Secao className="grid max-w-[30rem] gap-4 md:flex md:max-w-none md:flex-wrap md:items-center md:gap-x-8 md:gap-y-4">
                {metaDaViagem ? (<div className="grid gap-2 md:w-[26rem] md:shrink-0">
                  <p className="text-sm text-muted-foreground"><TextoProgresso p={progMeta} />{metaDaViagem.status === 'ativa' && progMeta.situacao === 'atrasada' && <span className="ml-2 inline-flex items-center gap-1 font-medium text-warning"><Clock className="size-4" aria-hidden />Atrasada</span>}</p>
                  <ProgressoDaMeta meta={metaDaViagem} p={progMeta} />
                </div>) : <p className="text-sm text-muted-foreground">Defina uma meta para acompanhar quanto já foi guardado.</p>}
                <div><Button variant="outline" asChild><Link to={`/viagens/${proxima.id}`}>Abrir viagem<ArrowRight aria-hidden /></Link></Button></div>
              </Secao>
              </div>
            </div>) : (
              <Secao>
                <Titulo icone={Luggage}>Próxima viagem</Titulo>
                <div className="mt-3 grid gap-3"><p className="text-sm text-muted-foreground">Nenhuma viagem marcada. Que tal escolher um destino da lista de desejos?</p><div><Button variant="outline" asChild><Link to="/destinos">Ver destinos<ArrowRight aria-hidden /></Link></Button></div></div>
              </Secao>
            )}
          </Card>

          <section className="entrada grid gap-3 lg:col-span-2" style={entrada(1)}>
            <div className="flex min-h-9 items-center justify-between gap-3"><Titulo icone={Target}>Metas ativas</Titulo><Button variant="ghost" asChild className="-mr-3"><Link to="/metas">Ver metas<ArrowRight aria-hidden /></Link></Button></div>
            {metas.length === 0 ? <Card className="py-0"><Secao><p className="text-sm text-muted-foreground">Nenhuma meta ativa. <Link to="/metas" className="font-medium text-foreground underline underline-offset-4">Criar uma meta</Link></p></Secao></Card>
              : <MetasArrastaveis metas={metas} className="grid gap-4 lg:grid-cols-2">{(m, alca) => <MetaResumo meta={m} alca={alca} />}</MetasArrastaveis>}
          </section>

          <CardRecolhivel id="visao-checklist" className="entrada" style={entrada(2)} icone={ListChecks} titulo={`Checklist${proxima ? ` · ${proxima.name}` : ''}`} resumo={proxima && itensViagem.length > 0 ? `${g.feitos} de ${g.total} itens` : undefined}>
            {!proxima || itensViagem.length === 0 ? (
              <Secao><p className="text-sm text-muted-foreground">{proxima ? 'O checklist desta viagem está vazio.' : 'Sem viagem para acompanhar.'} {proxima && <Link to={`/viagens/${proxima.id}`} className="font-medium text-foreground underline underline-offset-4">Montar checklist</Link>}</p></Secao>
            ) : (<>
              <Secao className="grid gap-3">
                <div className="flex items-end justify-between gap-3"><p className="text-3xl font-semibold tabular-nums"><AnimatedNumber valor={g.pct} formato="percentual" /></p><p className="text-sm text-muted-foreground"><AnimatedNumber valor={g.feitos} formato="inteiro" /> de <AnimatedNumber valor={g.total} formato="inteiro" /> itens</p></div>
                <ProgressoSegmentado rotulo="Progresso do checklist" alvo={g.total} segmentos={[{ person: 'hugo', valor: g.hugo.feitos }, { person: 'cecilia', valor: g.cecilia.feitos }]} dica={(sg) => `${pessoas[sg.person]}: ${sg.valor} ${sg.valor === 1 ? 'item' : 'itens'}`} />
                <p className="text-sm text-muted-foreground">{pessoas.hugo}: {g.hugo.feitos} de {g.hugo.total} · {pessoas.cecilia}: {g.cecilia.feitos} de {g.cecilia.total}</p>
              </Secao>
              {pendentes.length > 0 && (<>
                <Separator />
                <Secao>
                  <h3 className="mb-2 text-sm font-medium">Pendentes mais próximos</h3>
                  <ul className="grid gap-2 text-sm">{pendentes.map((i) => <li key={i.id} className="flex items-center gap-2"><PessoaAvatar person={i.owner} className="size-5 text-xs" /><span className="truncate">{i.text}</span></li>)}</ul>
                </Secao>
              </>)}
            </>)}
          </CardRecolhivel>

          <Link to="/acerto" aria-label="Saldo entre vocês: abrir o acerto de contas" className="entrada block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring" style={entrada(3)}>
            <Card className="h-full gap-0 py-0 transition-colors hover:bg-accent/40">
              <Secao><Titulo icone={Receipt}>Saldo entre vocês</Titulo></Secao>
              <Separator />
              <Secao>
                <p className="text-3xl font-semibold tabular-nums">{saldo ? <AnimatedNumber valor={saldo.valor} /> : 'Em dia'}</p>
                <p className="mt-1 text-sm text-muted-foreground">{saldo ? `${pessoas[saldo.devedor]} deve a ${pessoas[saldo.credor]}.` : 'Ninguém deve nada.'}</p>
                <p className="mt-3 text-xs text-muted-foreground">Total gasto nas viagens: <span className="font-medium text-foreground tabular-nums">{formatarMoeda(totalGasto(gastos))}</span></p>
              </Secao>
              <Separator />
              <Secao className="flex items-center gap-2 py-3 text-sm font-medium sm:py-3">Ver acerto de contas<ArrowRight className="size-4" aria-hidden /></Secao>
            </Card>
          </Link>

          <CardRecolhivel id="visao-atividade" className="entrada lg:col-span-2" style={entrada(4)} icone={Activity} titulo="Atividade recente" resumo={atividade.length > 0 ? `${Math.min(atividade.length, LIMITE_ATIVIDADES)} ${Math.min(atividade.length, LIMITE_ATIVIDADES) === 1 ? 'atividade' : 'atividades'}` : undefined}>
            <Secao className="max-w-3xl py-2 sm:py-2">
              {atividade.length === 0 ? <p className="py-3 text-sm text-muted-foreground">Quando vocês registrarem gastos, guardarem valores ou marcarem itens, aparece aqui.</p> : (
                <ul className="sem-entrada grid divide-y" data-testid="atividades">
                  {atividade.slice(0, LIMITE_ATIVIDADES).map((a) => {
                    const Icone = { gasto: Receipt, aporte: Target, checklist: ListChecks }[a.tipo]
                    return (
                      <li key={a.id}>
                        <Link to={a.link} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md py-3 hover:bg-accent sm:flex-nowrap">
                          <span className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-0">
                            <Icone className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                            <span className="min-w-0"><span className="block truncate text-sm font-medium">{a.texto}</span><span className="block truncate text-sm text-muted-foreground">{a.detalhe}</span></span>
                          </span>
                          <span className="flex items-center gap-2 text-sm text-muted-foreground"><PessoaAvatar person={a.pessoa} anel className="size-6 text-xs" /><span className="sm:w-20">{pessoas[a.pessoa]}</span></span>
                          <span className="text-xs whitespace-nowrap text-muted-foreground sm:w-24 sm:text-right">{tempoRelativo(a.quando)}</span>
                          <span className="ml-auto text-sm font-semibold whitespace-nowrap tabular-nums sm:w-28 sm:text-right">{a.valor ?? ''}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Secao>
            
          </CardRecolhivel>
        </div>
      </Carregavel>
    </>
  )
}
