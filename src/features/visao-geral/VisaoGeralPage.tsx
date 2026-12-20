import { Activity, ArrowRight, ChevronDown, CalendarDays, Clock, Flag as FlagIcon, ListChecks, Luggage, Plane, Receipt, Target } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { TextoProgresso } from '@/features/metas/GoalCard'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useDesktop } from '@/hooks/use-media-query'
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
import { usePeople } from '@/hooks/use-people'
import { useAuth } from '@/lib/auth'
import { atividadeRecente, cronograma, LIMITE_ATIVIDADES, type EventoCronograma } from '@/lib/atividade'
import { ordenarItens, progressoGeral } from '@/lib/checklist'
import { capitalizar } from '@/lib/lugar'
import { rotuloDaViagem } from '@/lib/destinos'
import { checklist, contributions, destinations, expenses, goals, itinerary, settlements, trips } from '@/lib/data/store'
import { calcularSaldo, formatarData, formatarMoeda, hojeISO, totalGasto } from '@/lib/finance'
import { diasAte } from '@/lib/notificacoes'
import { tempoRelativo } from '@/lib/notificacoes'
import { proximaViagem } from '@/lib/trips'
import type { Goal } from '@/lib/types'

const entrada = (i: number) => ({ '--i': i }) as React.CSSProperties

/** Seção de um card: padding confortável; as seções vêm separadas por <Separator />. */
function Secao({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>
}
function Titulo({ icone: Icone, children }: { icone: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; children: React.ReactNode }) {
  return <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Icone className="size-4" aria-hidden />{children}</h2>
}
/** Linha de dado: rótulo e legenda à esquerda, valor à direita (nunca quebra nem passa da largura). */
function Linha({ rotulo, valor, detalhe, className = '' }: { rotulo: string; valor: React.ReactNode; detalhe?: string; className?: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0 ${className}`}>
      <div className="min-w-0">
        <p className="text-sm font-medium">{rotulo}</p>
        {detalhe && <p className="mt-0.5 text-xs text-muted-foreground">{detalhe}</p>}
      </div>
      <p className="shrink-0 text-right text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums">{valor}</p>
    </div>
  )
}

const chaveAtividade = (pessoa: string | null) => `flyer-secao:${pessoa ?? 'local'}:atividade-recente`
function lidoAtividade(pessoa: string | null): boolean | null { try { const v = localStorage.getItem(chaveAtividade(pessoa)); return v === '1' ? true : v === '0' ? false : null } catch { return null } }

function MetaResumo({ meta }: { meta: Goal }) {
  const p = useGoalProgress(meta)
  const status = meta.status === 'concluida' ? 'concluida' : p.situacao
  return (
    <li className="grid gap-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{meta.title}</span><SituacaoBadge situacao={status} /></div>
      <ProgressoDaMeta meta={meta} p={p} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="font-medium tabular-nums">{p.texto}</span>
        <span className="text-muted-foreground">{meta.deadline ? `Prazo: ${formatarData(meta.deadline)}` : 'Sem prazo'}</span>
      </div>
    </li>
  )
}

const iconeEvento = { roteiro: CalendarDays, inicio: Plane, fim: FlagIcon, prazo: Target }
const diaCurto = (d: string, hoje: string) => {
  const n = diasAte(d, hoje)
  const base = new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
  return n === 0 ? `Hoje · ${base}` : n === 1 ? `Amanhã · ${base}` : base
}

export function VisaoGeralPage() {
  const { nome, pessoa: euPessoa } = useAuth()
  const desktop = useDesktop()
  const [atividadeAberta, setAtividadeAberta] = useState(() => lidoAtividade(euPessoa) ?? desktop)
  const pessoas = usePeople()
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const acertos = settlements.useRows()
  const roteiro = itinerary.useRows()
  const todasMetas = goals.useRows()
  const aportes = contributions.useRows()
  const itens = checklist.useRows()
  const metas = todasMetas.filter((g) => g.status === 'ativa').slice(0, 4)
  const hoje = hojeISO()
  const proxima = proximaViagem(viagens, hoje)
  const saldo = calcularSaldo(gastos, acertos)
  const dias = proxima ? Math.max(0, diasAte(proxima.start_date, hoje)) : 0
  const metaDaViagem = proxima ? todasMetas.find((g) => g.kind === 'financeira_viagem' && g.trip_id === proxima.id && g.status !== 'arquivada') : undefined
  const progMeta = useGoalProgress(metaDaViagem ?? ({ kind: 'financeira_geral', target_amount: 0, id: '', status: 'ativa' } as unknown as Goal))
  const itensViagem = proxima ? itens.filter((i) => i.trip_id === proxima.id) : []
  const g = progressoGeral(itensViagem)
  const pendentes = ordenarItens(itensViagem).filter((i) => !i.done).slice(0, 5)
  const eventos = cronograma({ trips: viagens, itinerary: roteiro, goals: todasMetas }, hoje)
  const atividade = atividadeRecente({ expenses: gastos, contributions: aportes, checklist: itens, goals: todasMetas, trips: viagens, nomes: pessoas, moeda: formatarMoeda })
  const porDia = new Map<string, EventoCronograma[]>()
  for (const e of eventos) porDia.set(e.dia, [...(porDia.get(e.dia) ?? []), e])

  return (
    <>
      <PageHeader titulo={`Olá, ${nome || 'vocês'}`} acao={<RegistrarGasto tripId={proxima?.id} />} />
      <Carregavel>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="entrada gap-0 py-0 lg:col-span-2" style={entrada(0)}>
            {proxima ? (<>
              <Secao>
                <Titulo icone={Luggage}>Próxima viagem</Titulo>
                <div className="mt-3 flex items-center gap-3"><Flag code={proxima.country_code} className="h-6 w-8" /><div><CardTitle className="text-xl">{proxima.name}</CardTitle><p className="text-sm text-muted-foreground">{rotuloDaViagem(proxima, destinations.all())} · {nomePais(proxima.country_code)}</p></div></div>
                <p className="mt-2 flex items-center gap-1.5 text-sm"><CalendarDays className="size-4 text-muted-foreground" aria-hidden />{formatarData(proxima.start_date)} a {formatarData(proxima.end_date)}</p>
              </Secao>
              <Separator />
              <Secao>
                <div className="divide-y">
                  <Linha rotulo="Dias restantes" valor={<AnimatedNumber valor={dias > 0 ? dias : 0} formato="inteiro" />} detalhe={dias === 0 ? 'começa hoje ou já começou' : dias === 1 ? 'dia para a viagem' : 'dias para a viagem'} />
                  <Linha rotulo="Orçamento previsto" valor={proxima.budget > 0 ? <AnimatedNumber valor={proxima.budget} /> : '—'} detalhe={proxima.budget > 0 ? 'soma dos orçamentos escolhidos' : 'nenhum orçamento escolhido'} />
                  <Linha className="max-md:hidden" rotulo="Valor guardado" valor={metaDaViagem ? <AnimatedNumber valor={progMeta.atual} /> : '—'} detalhe={metaDaViagem ? `de ${formatarMoeda(progMeta.alvo)}` : 'sem meta'} />
                </div>
              </Secao>
              <Separator />
              <Secao className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:flex-nowrap">
                <div className="min-w-0 flex-1 max-md:hidden">
                  {metaDaViagem ? (<div className="grid gap-1.5">
                    <ProgressoDaMeta meta={metaDaViagem} p={progMeta} />
                    <p className="text-sm text-muted-foreground"><TextoProgresso p={progMeta} />{metaDaViagem.status === 'ativa' && progMeta.situacao === 'atrasada' && <span className="ml-2 inline-flex items-center gap-1 font-medium text-warning"><Clock className="size-3.5" aria-hidden />Atrasada</span>}</p>
                  </div>) : <p className="text-sm text-muted-foreground">Defina uma meta para acompanhar quanto já foi guardado.</p>}
                </div>
                <Button variant="outline" asChild className="ml-auto"><Link to={`/viagens/${proxima.id}`}>Abrir viagem<ArrowRight aria-hidden /></Link></Button>
              </Secao>
            </>) : (
              <Secao>
                <Titulo icone={Luggage}>Próxima viagem</Titulo>
                <div className="mt-3 grid gap-3"><p className="text-sm text-muted-foreground">Nenhuma viagem marcada. Que tal escolher um destino da lista de desejos?</p><div><Button variant="outline" asChild><Link to="/destinos">Ver destinos<ArrowRight aria-hidden /></Link></Button></div></div>
              </Secao>
            )}
          </Card>

          <Card className="entrada gap-0 py-0 max-md:hidden" style={entrada(1)}>{/* Metas: escondido no celular por enquanto (código e dados mantidos) */}
            <Secao><Titulo icone={Target}>Metas ativas</Titulo></Secao>
            <Separator />
            <Secao className="flex-1">
              {metas.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma meta ativa. <Link to="/metas" className="font-medium text-foreground underline underline-offset-4">Criar uma meta</Link></p>
                : <ul className="grid gap-4">{metas.map((m) => <MetaResumo key={m.id} meta={m} />)}</ul>}
            </Secao>
            <Separator />
            <Secao className="py-3 sm:py-3"><Button variant="ghost" asChild className="-ml-3"><Link to="/metas">Ver metas<ArrowRight aria-hidden /></Link></Button></Secao>
          </Card>

          <Card className="entrada gap-0 py-0" style={entrada(2)}>
            <Secao><Titulo icone={CalendarDays}>Cronograma · próximos 14 dias</Titulo></Secao>
            <Separator />
            <Secao>
              {eventos.length === 0 ? <p className="text-sm text-muted-foreground">Nada marcado nos próximos 14 dias: sem roteiro, viagens ou prazos de metas.</p> : (
                <ol className="grid gap-5">
                  {[...porDia.entries()].map(([dia, lista]) => (
                    <li key={dia}>
                      <h3 className="mb-2 text-xs font-semibold text-muted-foreground">{capitalizar(diaCurto(dia, hoje))}</h3>
                      <ul className="grid gap-1.5 border-l pl-3">
                        {lista.map((e, i) => {
                          const Icone = iconeEvento[e.tipo]
                          return (
                            <li key={i}>
                              <Link to={e.link} className="flex items-start gap-3 rounded-md px-1 py-1.5 hover:bg-accent">
                                <span className="mt-0.5 w-11 shrink-0 text-sm tabular-nums text-muted-foreground">{e.hora ?? ''}</span>
                                <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                                <span className="min-w-0"><span className="block text-sm font-medium">{e.titulo}</span>{e.detalhe && <span className="block truncate text-xs text-muted-foreground">{e.detalhe}</span>}</span>
                              </Link>
                            </li>
                          )
                        })}
                      </ul>
                    </li>
                  ))}
                </ol>
              )}
            </Secao>
          </Card>

          <Card className="entrada gap-0 py-0" style={entrada(3)}>
            <Secao><Titulo icone={ListChecks}>Checklist{proxima ? ` · ${proxima.name}` : ''}</Titulo></Secao>
            <Separator />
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
                  <ul className="grid gap-2 text-sm">{pendentes.map((i) => <li key={i.id} className="flex items-center gap-2"><PessoaAvatar person={i.owner} className="size-5 text-[9px]" /><span className="truncate">{i.text}</span></li>)}</ul>
                </Secao>
              </>)}
            </>)}
          </Card>

          <Link to="/acerto" aria-label="Saldo entre vocês: abrir o acerto de contas" className="entrada block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring" style={entrada(4)}>
            <Card className="h-full gap-0 py-0 transition-colors hover:bg-accent/40">
              <Secao><Titulo icone={Receipt}>Saldo entre vocês</Titulo></Secao>
              <Separator />
              <Secao>
                <p className="text-3xl font-semibold tabular-nums">{saldo ? <AnimatedNumber valor={saldo.valor} /> : 'Em dia'}</p>
                <p className="mt-1 text-sm text-muted-foreground">{saldo ? `${pessoas[saldo.devedor]} deve a ${pessoas[saldo.credor]}.` : 'Ninguém deve nada.'}</p>
                <p className="mt-3 text-xs text-muted-foreground">Total gasto nas viagens: <span className="font-medium text-foreground tabular-nums">{formatarMoeda(totalGasto(gastos))}</span></p>
              </Secao>
              <Separator />
              <Secao className="flex items-center justify-between py-3 text-sm font-medium sm:py-3">Ver acerto de contas<ArrowRight className="size-4" aria-hidden /></Secao>
            </Card>
          </Link>

          <Card className="entrada gap-0 py-0 lg:col-span-2" style={entrada(5)}>
          <Collapsible open={atividadeAberta} onOpenChange={(v) => { setAtividadeAberta(v); try { localStorage.setItem(chaveAtividade(euPessoa), v ? '1' : '0') } catch { /* sem armazenamento */ } }}>
            <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-6">
              <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground"><Activity className="size-4 shrink-0" aria-hidden />Atividade recente</span>
              <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">{atividade.length > 0 && <span>{Math.min(atividade.length, LIMITE_ATIVIDADES)} {Math.min(atividade.length, LIMITE_ATIVIDADES) === 1 ? 'atividade' : 'atividades'}</span>}<ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden /></span>
            </CollapsibleTrigger>
            <CollapsibleContent>
            <Separator />
            <Secao className="py-2 sm:py-2">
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
                          <span className="flex items-center gap-2 text-sm text-muted-foreground"><PessoaAvatar person={a.pessoa} anel className="size-6 text-[9px]" /><span className="sm:w-20">{pessoas[a.pessoa]}</span></span>
                          <span className="text-xs whitespace-nowrap text-muted-foreground sm:w-24 sm:text-right">{tempoRelativo(a.quando)}</span>
                          <span className="ml-auto text-sm font-semibold whitespace-nowrap tabular-nums sm:w-28 sm:text-right">{a.valor ?? ''}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Secao>
            </CollapsibleContent>
          </Collapsible>
          </Card>
        </div>
      </Carregavel>
    </>
  )
}
