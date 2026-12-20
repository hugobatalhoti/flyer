import { ArrowLeft, Check, Clock, Copy, ExternalLink, MoreHorizontal, Pencil, Plus, Scale, Trash2, Undo2 } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { IconButton } from '@/components/IconButton'
import { SecaoRecolhivel } from '@/components/SecaoRecolhivel'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Estrelas } from '@/components/Estrelas'
import { ResponsiveDialog } from '@/components/ResponsiveDialog'
import { EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { compararCategoria, noitesDaViagem, resumoContagens, totalAdicionais, totalCasal, valorPorPessoa } from '@/lib/budgets'
import { resumoDeHorarios, temHorarios } from '@/lib/horarios'
import { categoriasOrcamento } from '@/lib/catalogos/orcamento'
import { definirEscolha, desfazerEscolha, duplicarOrcamento, excluirOrcamento } from '@/lib/data/orcamentos'
import { budgets } from '@/lib/data/store'
import { formatarMoeda } from '@/lib/finance'
import { labels, type Budget, type BudgetCategory, type Trip } from '@/lib/types'
import { ComparacaoOrcamentos } from './ComparacaoOrcamentos'
import { ResumoHorarios } from './HorariosOrcamento'
import { OrcamentoFormDialog } from './OrcamentoForm'

const nota = (n: number | null) => (n == null ? null : `${String(n).replace('.', ',')}`)

export function Orcamentos({ viagem, gasto }: { viagem: Trip; gasto: number }) {
  const todos = budgets.useRows().filter((b) => b.trip_id === viagem.id).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const [categoria, setCategoria] = useState<BudgetCategory>('hospedagem')
  const [comparar, setComparar] = useState(false)
  const [form, setForm] = useState<{ aberto: boolean; orc?: Budget }>({ aberto: false })
  const [detalhe, setDetalhe] = useState<Budget>()
  const daCategoria = useMemo(() => todos.filter((b) => b.category === categoria), [todos, categoria])
  const cmp = compararCategoria(daCategoria)
  const escolhidos = todos.filter((b) => b.chosen)
  const previsto = viagem.budget
  const pct = previsto > 0 ? Math.min(100, Math.round((gasto / previsto) * 100)) : 0
  const noites = noitesDaViagem(viagem.start_date, viagem.end_date)
  const podeComparar = daCategoria.length >= 2

  function escolher(b: Budget, ligar: boolean) {
    const antes = todos.filter((o) => o.chosen && o.category === b.category && o.id !== b.id)
    const r = definirEscolha(b, ligar)
    const desfazer = { label: 'Desfazer', onClick: () => desfazerEscolha(r, b.trip_id) }
    if (ligar) toast.success(`“${b.name}” escolhido.`, { description: antes[0] ? `Substitui “${antes[0].name}”. O previsto da viagem foi atualizado.` : 'O previsto da viagem foi atualizado.', action: desfazer })
    else toast.info(`Escolha de “${b.name}” removida.`, { description: 'O previsto da viagem foi atualizado.', action: desfazer })
  }

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Card>
        <CardHeader>
          <CardDescription>Previsto contra real · soma dos orçamentos escolhidos</CardDescription>
          <CardTitle className="text-2xl"><AnimatedNumber valor={gasto} />{previsto > 0 && <span className="text-base font-normal text-muted-foreground"> de {formatarMoeda(previsto)}</span>}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {previsto > 0 ? (<>
            <Progress value={pct} aria-label="Orçamento usado" />
            <p className="text-sm text-muted-foreground">{gasto > previsto ? `Passou ${formatarMoeda(gasto - previsto)} do previsto.` : `${pct}% do previsto. Restam ${formatarMoeda(previsto - gasto)}.`}</p>
            {escolhidos.length > 0 && (
              <ul className="grid gap-1.5" aria-label="Orçamentos escolhidos">
                {escolhidos.map((e) => {
                  const adic = totalAdicionais(e)
                  return (
                    <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                      <span className="flex min-w-0 items-center gap-2"><Badge variant="secondary">Escolhido</Badge><span className="min-w-0 truncate" title={e.name}>{labels.budgetCategory[e.category]}: {e.name}</span></span>
                      <span className="text-right"><span className="font-semibold"><AnimatedNumber valor={totalCasal(e)} /></span>{adic > 0 && <span className="block text-xs text-muted-foreground">inclui {formatarMoeda(adic)} em adicionais</span>}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </>) : <p className="text-sm text-muted-foreground">Escolha um orçamento em cada categoria: a soma deles vira o previsto da viagem.</p>}
        </CardContent>
      </Card>

      <Tabs value={categoria} onValueChange={(v) => { setCategoria(v as BudgetCategory); setComparar(false) }}>
        <TabsList aria-label="Categoria do orçamento" className="w-full justify-start overflow-x-auto [scrollbar-width:none] sm:w-fit [&::-webkit-scrollbar]:hidden">
          {categoriasOrcamento.map((c) => (
            <TabsTrigger key={c} value={c} className="flex-none gap-1.5 sm:px-4">
              {labels.budgetCategory[c]}<Badge variant="secondary" className="px-1.5">{todos.filter((b) => b.category === c).length}</Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {comparar && podeComparar ? (
        <ComparacaoOrcamentos orcamentos={daCategoria} categoria={categoria} viagem={viagem} aoVoltar={() => setComparar(false)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-start gap-x-4 gap-y-2">
            <p className="text-sm text-muted-foreground">{categoria === 'pacote' ? 'Pacotes cobrem passeios, ingressos e até a viagem inteira. Dá para escolher vários: eles se somam.' : `Escolha uma alternativa de ${labels.budgetCategory[categoria].toLowerCase()}: só uma conta no previsto.`}</p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setComparar(true)} disabled={!podeComparar} title={podeComparar ? undefined : 'Cadastre pelo menos 2 orçamentos nesta categoria para comparar'}><Scale aria-hidden />Comparar</Button>
              <Button variant="outline" onClick={() => setForm({ aberto: true })}><Plus aria-hidden />Novo orçamento</Button>
            </div>
          </div>
          {daCategoria.length === 0 ? (
            <EmptyState icone={Scale} titulo={`Nenhum orçamento de ${labels.budgetCategory[categoria].toLowerCase()}`} texto="Monte alternativas e compare o custo-benefício." acao={<Button variant="outline" onClick={() => setForm({ aberto: true })}>Criar o primeiro</Button>} />
          ) : (
            <ul className="grid items-stretch gap-4 lg:grid-cols-2 2xl:grid-cols-3">
              {daCategoria.map((b, idx) => {
                const total = totalCasal(b)
                const adic = totalAdicionais(b)
                const extras = b.extras ?? []
                const horario = temHorarios(b.schedule)
                const secao = (nome: string) => `orc-${b.id}-${nome}`
                const lista = (itens: string[]) => <ul className="flex flex-wrap gap-1.5">{itens.map((t) => <li key={t} className="max-w-full"><Badge variant="secondary" className="max-w-full" title={t}><span className="truncate">{t}</span></Badge></li>)}</ul>
                return (
                  <li key={b.id} className="entrada flex min-w-0" style={{ '--i': idx } as React.CSSProperties}>
                    <Card className="w-full min-w-0 gap-4">
                      <CardHeader className="gap-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <CardTitle className="min-w-0 truncate text-base" title={b.name}>{b.name}</CardTitle>
                            {b.chosen && <Badge><Check aria-hidden />Escolhido</Badge>}
                            {podeComparar && cmp.maisBarato === b.id && <Badge variant="success">Mais barato</Badge>}
                          </div>
                          <MenuOrcamento b={b} aoEditar={() => setForm({ aberto: true, orc: b })} aoDuplicar={() => { const novo = duplicarOrcamento(b); toast.success('Orçamento duplicado.'); setForm({ aberto: true, orc: novo }) }} />
                        </div>
                        <CardDescription className="truncate">{b.kind}{b.quality != null && <> · <span className="inline-flex translate-y-0.5 items-center gap-1"><Estrelas nota={b.quality} className="size-3.5" />{nota(b.quality)}/10</span></>}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex min-w-0 flex-1 flex-col gap-3">
                        <div>
                          <dl className="grid grid-cols-3 gap-2 text-sm">
                            <div className="min-w-0"><dt className="text-muted-foreground">Casal</dt><dd className="truncate font-semibold"><AnimatedNumber valor={total} /></dd></div>
                            <div className="min-w-0"><dt className="text-muted-foreground">Por pessoa</dt><dd className="truncate font-semibold"><AnimatedNumber valor={valorPorPessoa(total)} /></dd></div>
                            {b.category === 'hospedagem' && <div className="min-w-0"><dt className="text-muted-foreground">Por noite</dt><dd className="truncate font-semibold">{formatarMoeda(total / noites)}</dd></div>}
                          </dl>
                          {adic > 0 && <p className="mt-1 text-xs text-muted-foreground">inclui {formatarMoeda(adic)} em adicionais</p>}
                        </div>
                        {horario && <p className="flex min-w-0 items-start gap-1.5 text-sm"><Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="min-w-0">{resumoDeHorarios(b)}</span></p>}
                        {resumoContagens(b) && <p className="text-xs text-muted-foreground">{resumoContagens(b)}</p>}
                        <div className="grid divide-y">
                          {b.includes.length > 0 && <SecaoRecolhivel lembrar id={secao('incluso')} titulo="Incluso" contador={b.includes.length}>{lista(b.includes)}</SecaoRecolhivel>}
                          {b.pros.length > 0 && <SecaoRecolhivel lembrar id={secao('pros')} titulo="Prós" contador={b.pros.length}>{lista(b.pros)}</SecaoRecolhivel>}
                          {b.cons.length > 0 && <SecaoRecolhivel lembrar id={secao('contras')} titulo="Contras" contador={b.cons.length}>{lista(b.cons)}</SecaoRecolhivel>}
                          {extras.length > 0 && (
                            <SecaoRecolhivel lembrar id={secao('adicionais')} titulo="Custos adicionais" contador={extras.length}>
                              <ul className="grid gap-1 text-sm">{extras.map((e) => <li key={e.id} className="flex justify-between gap-3"><span className="min-w-0 truncate" title={e.name}>{e.name}<span className="text-muted-foreground"> · {e.per_person ? 'por pessoa' : 'casal'}</span></span><span className="shrink-0 font-medium">{formatarMoeda(e.amount * (b.currency === 'BRL' ? 1 : b.exchange_rate) * (e.per_person ? 2 : 1))}</span></li>)}</ul>
                            </SecaoRecolhivel>
                          )}
                          {horario && <SecaoRecolhivel lembrar id={secao('horarios')} titulo="Horários"><ResumoHorarios b={b} viagem={viagem} /></SecaoRecolhivel>}
                        </div>
                        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
                          {b.chosen
                            ? <Button variant="outline" className="col-span-2" onClick={() => escolher(b, false)}><Undo2 aria-hidden />Remover escolha</Button>
                            : <Button variant="secondary" className="col-span-2" onClick={() => escolher(b, true)}><Check aria-hidden />Escolher este</Button>}
                          <Button variant="outline" className="col-span-2" onClick={() => setDetalhe(b)}>Detalhes</Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      <OrcamentoFormDialog aberto={form.aberto} aoMudar={(a) => !a && setForm({ aberto: false })} viagem={viagem} orcamento={form.orc} categoria={categoria} />
      <Detalhes b={detalhe} aoFechar={() => setDetalhe(undefined)} noites={noites} viagem={viagem} />
    </div>
  )
}

/** Menu ⋯ do orçamento: Editar, Duplicar (copia com "(cópia)" e abre a edição) e Excluir. */
function MenuOrcamento({ b, aoEditar, aoDuplicar }: { b: Budget; aoEditar: () => void; aoDuplicar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><IconButton label={`Opções do orçamento ${b.name}`} variant="ghost" className="-mt-1 -mr-2 shrink-0"><MoreHorizontal aria-hidden /></IconButton></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoEditar}><Pencil className="size-4" aria-hidden />Editar</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoDuplicar}><Copy className="size-4" aria-hidden />Duplicar</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 text-destructive focus:text-destructive md:min-h-0" onSelect={() => setConfirmando(true)}><Trash2 className="size-4" aria-hidden />Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{b.name}”?</AlertDialogTitle>
            <AlertDialogDescription>{b.chosen ? 'Ele está escolhido: o previsto da viagem será recalculado.' : 'Esta alternativa será apagada.'}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive-hover" onClick={() => excluirOrcamento(b)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function Detalhes({ b, aoFechar, noites, viagem }: { b?: Budget; aoFechar: () => void; noites: number; viagem: Trip }) {
  if (!b) return null
  const total = totalCasal(b)
  const adic = totalAdicionais(b)
  const lista = (t: string, l: string[]) => l.length > 0 && <div><h4 className="mb-1.5 text-sm font-medium">{t}</h4><ul className="flex flex-wrap gap-1.5">{l.map((x) => <li key={x}><Badge variant="secondary">{x}</Badge></li>)}</ul></div>
  return (
    <ResponsiveDialog aberto aoMudar={(a) => !a && aoFechar()} titulo={b.name} descricao={`${labels.budgetCategory[b.category]} · ${b.kind}`}>
      <div className="grid gap-4 pt-1">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-muted-foreground">Casal</dt><dd className="font-semibold">{formatarMoeda(total)}</dd></div>
          <div><dt className="text-muted-foreground">Por pessoa</dt><dd className="font-semibold">{formatarMoeda(valorPorPessoa(total))}</dd></div>
          {b.category === 'hospedagem' && <div><dt className="text-muted-foreground">Por noite</dt><dd className="font-semibold">{formatarMoeda(total / noites)}</dd></div>}
          <div><dt className="text-muted-foreground">Qualidade</dt><dd className="flex items-center gap-2 font-semibold"><Estrelas nota={b.quality} />{b.quality == null ? 'Sem nota' : `${nota(b.quality)} de 10`}</dd></div>
        </dl>
        {adic > 0 && <p className="-mt-2 text-xs text-muted-foreground">Total inclui {formatarMoeda(adic)} em adicionais.</p>}
        {lista('Incluso', b.includes)}{lista('Prós', b.pros)}{lista('Contras', b.cons)}
        {(b.extras ?? []).length > 0 && <div><h4 className="mb-1.5 text-sm font-medium">Custos adicionais ({b.extras.length})</h4><ul className="grid gap-1 text-sm">{b.extras.map((e) => <li key={e.id} className="flex justify-between gap-3"><span className="min-w-0 truncate">{e.name}<span className="text-muted-foreground"> · {e.per_person ? 'por pessoa' : 'casal'}</span></span><span className="shrink-0 font-medium">{formatarMoeda(e.amount * (b.currency === 'BRL' ? 1 : b.exchange_rate) * (e.per_person ? 2 : 1))}</span></li>)}</ul></div>}
        {temHorarios(b.schedule) && <div><h4 className="mb-1.5 text-sm font-medium">Horários</h4><ResumoHorarios b={b} viagem={viagem} /></div>}
        {b.notes && <div><h4 className="mb-1 text-sm font-medium">Observações</h4><p className="text-sm whitespace-pre-line text-muted-foreground">{b.notes}</p></div>}
        {b.link && <a href={b.link} target="_blank" rel="noreferrer noopener" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium underline underline-offset-4">Abrir link<ExternalLink className="size-3.5" aria-hidden /></a>}
        <div className="sticky bottom-0 -mx-[var(--rd-px,0px)] border-t bg-background px-[var(--rd-px,0px)] py-3"><Button variant="outline" onClick={aoFechar}><ArrowLeft aria-hidden />Voltar aos orçamentos</Button></div>
      </div>
    </ResponsiveDialog>
  )
}
