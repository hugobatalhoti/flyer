import { ArrowLeft, ChevronRight, HandCoins, MoreHorizontal, Receipt, Trash2 } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useState } from 'react'
import { useDesktop } from '@/hooks/use-media-query'
import { Link, useParams } from 'react-router-dom'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ExpenseFormDialog } from '@/features/gastos/ExpenseForm'
import { RegistrarGasto } from '@/features/gastos/RegistrarGasto'
import { usePeople } from '@/hooks/use-people'
import { expenses, settlements, trips } from '@/lib/data/store'
import { calcularSaldo, dividir, emReais, formatarData, formatarMoeda, gastoDaViagem, hojeISO, totalGasto } from '@/lib/finance'
import { labels, type Expense } from '@/lib/types'
import { Checklist } from './Checklist'
import { MetaDaViagem } from './MetaDaViagem'
import { Orcamentos } from './Orcamentos'
import { Roteiro } from './Roteiro'
import { TripFormDialog } from './TripForm'

export function ViagemPage() {
  const { id = '' } = useParams()
  const viagem = trips.useRows().find((t) => t.id === id)
  const gastos = expenses.useRows().filter((g) => g.trip_id === id).sort((a, b) => b.spent_on.localeCompare(a.spent_on))
  const acertos = settlements.useRows().filter((s) => s.trip_id === id)
  const pessoas = usePeople()
  const [editando, setEditando] = useState(false)
  const [gastoEdit, setGastoEdit] = useState<Expense>()
  const desktop = useDesktop()

  return (
    <div className="max-md:flex max-md:h-[calc(100dvh-var(--topo)-3rem-var(--reserva-inf))] max-md:flex-col max-md:overflow-hidden">
    <Carregavel>
      {!viagem ? (
        <EmptyState icone={Receipt} titulo="Viagem não encontrada" texto="Ela pode ter sido excluída." acao={<Button variant="outline" asChild><Link to="/viagens">Voltar às viagens</Link></Button>} />
      ) : (() => {
        const gasto = gastoDaViagem(viagem, gastos)
        const saldo = calcularSaldo(gastos, acertos)
        const pagou = { hugo: totalGasto(gastos.filter((g) => g.paid_by === 'hugo')), cecilia: totalGasto(gastos.filter((g) => g.paid_by === 'cecilia')) }
        return (
          <>
            <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2 max-md:hidden"><Link to="/viagens"><ArrowLeft aria-hidden />Viagens</Link></Button>
            <PageHeader titulo={viagem.name} descricao={`${formatarData(viagem.start_date)} a ${formatarData(viagem.end_date)} · ${labels.tripStatus[viagem.status]}`} resumo={`${formatarData(viagem.start_date)} a ${formatarData(viagem.end_date)} · ${labels.tripStatus[viagem.status]}`}
              acao={<div className="flex items-center gap-2"><IconButton label="Editar ou excluir viagem" variant="outline" onClick={() => setEditando(true)}><MoreHorizontal aria-hidden /></IconButton><RegistrarGasto tripId={viagem.id} /></div>} />
            {/* Metas: escondidas no celular por enquanto */}
            <div className="max-md:hidden"><MetaDaViagem viagem={viagem} /></div>

            <Tabs defaultValue={viagem.status === 'concluida' || viagem.start_date <= hojeISO() ? 'gastos' : 'orcamento'} className="min-w-0 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col">
              <TabsList className="mb-4 h-auto w-full justify-start overflow-x-auto [scrollbar-width:none] max-md:mb-2 max-md:grid max-md:shrink-0 max-md:grid-cols-4 max-md:overflow-visible sm:w-fit [&::-webkit-scrollbar]:hidden" aria-label="Seções da viagem">
                {[['orcamento', 'Orçamento'], ['roteiro', 'Roteiro'], ['checklist', 'Checklist'], ['gastos', 'Gastos'], ['acerto', 'Acerto de contas']].map(([v, r]) => <TabsTrigger key={v} value={v} className={`min-h-10 flex-none px-3 md:min-h-8 max-md:flex-1 max-md:px-1 max-md:text-[13px] ${v === 'acerto' ? 'max-md:hidden' : ''}`}>{r}</TabsTrigger>)}
              </TabsList>

              <TabsContent value="gastos" className="max-md:min-h-0 max-md:overflow-y-auto">
                {gastos.length === 0 ? (
                  <EmptyState icone={Receipt} titulo="Sem gastos ainda" texto={viagem.approx_total != null ? `Esta viagem usa o total aproximado de ${formatarMoeda(viagem.approx_total)}. Registrar gastos detalhados passa a valer no lugar dele.` : 'Registre o primeiro gasto pelo botão acima.'} />
                ) : (
                  <ul className="grid gap-2">
                    {gastos.map((g) => (
                      <li key={g.id}>
                        <button type="button" onClick={() => setGastoEdit(g)} aria-label={`Editar gasto: ${g.description || labels.category[g.category]}`} className="flex min-h-14 w-full items-center gap-3 rounded-lg border bg-card px-4 py-2 text-left transition-colors hover:bg-accent/50">
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{g.description || labels.category[g.category]}</p>
                            <p className="text-sm text-muted-foreground">{g.description && `${labels.category[g.category]} · `}{formatarData(g.spent_on)} · {pessoas[g.paid_by]} pagou{g.share_hugo !== 50 && ` · ${pessoas.hugo} ${g.share_hugo}%`}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold"><AnimatedNumber valor={g.amount} moeda={g.currency} /></p>
                            {g.currency !== 'BRL' && <p className="text-sm text-muted-foreground">{formatarMoeda(emReais(g))}</p>}
                            <p className="sr-only">Parte de {pessoas.hugo}: {formatarMoeda(dividir(g).hugo)}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {!desktop && (
                  <Link to="/acerto" className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-2 text-sm">
                    <span>Acerto desta viagem: <strong className="font-semibold">{saldo ? `${pessoas[saldo.devedor]} deve ${formatarMoeda(saldo.valor)} a ${pessoas[saldo.credor]}` : 'em dia'}</strong></span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                )}
              </TabsContent>

              <TabsContent value="acerto" className="grid gap-4 max-md:min-h-0 max-md:overflow-y-auto">
                <Card>
                  <CardHeader><CardDescription>Saldo desta viagem</CardDescription><CardTitle className="text-2xl">{saldo ? <AnimatedNumber valor={saldo.valor} /> : 'Tudo certo'}</CardTitle></CardHeader>
                  <CardContent className="grid gap-3">
                    <p className="text-sm text-muted-foreground">{saldo ? `${pessoas[saldo.devedor]} deve a ${pessoas[saldo.credor]}.` : 'Ninguém deve nada nesta viagem.'}</p>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-muted-foreground">{pessoas.hugo} pagou</dt><dd className="font-semibold"><AnimatedNumber valor={pagou.hugo} /></dd></div>
                      <div><dt className="text-muted-foreground">{pessoas.cecilia} pagou</dt><dd className="font-semibold"><AnimatedNumber valor={pagou.cecilia} /></dd></div>
                    </dl>
                    {saldo && <div><Button variant="secondary" onClick={() => settlements.insert({ trip_id: viagem.id, from_person: saldo.devedor, to_person: saldo.credor, amount: saldo.valor, paid_on: hojeISO() })}><HandCoins aria-hidden />Marcar como pago</Button></div>}
                  </CardContent>
                </Card>
                {acertos.length > 0 && (
                  <Card>
                    <CardHeader><CardTitle className="text-base">Acertos já pagos</CardTitle></CardHeader>
                    <CardContent className="grid divide-y text-sm">
                      {acertos.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-2 py-1.5">
                          <span>{formatarData(a.paid_on)} · {pessoas[a.from_person]} pagou {formatarMoeda(a.amount)} a {pessoas[a.to_person]}</span>
                          <ConfirmDelete titulo="Desfazer este acerto?" descricao="O saldo volta a considerar este valor como devido." aoConfirmar={() => settlements.remove(a.id)}>
                            <IconButton label="Desfazer acerto"><Trash2 aria-hidden /></IconButton>
                          </ConfirmDelete>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="orcamento" className="max-md:min-h-0 max-md:overflow-y-auto"><Orcamentos viagem={viagem} gasto={gasto} /></TabsContent>

              <TabsContent value="roteiro" className="max-md:min-h-0 max-md:overflow-y-auto"><Roteiro viagem={viagem} /></TabsContent>
              <TabsContent value="checklist" className="max-md:min-h-0 max-md:overflow-y-auto"><Checklist viagem={viagem} /></TabsContent>
            </Tabs>

            <TripFormDialog aberto={editando} aoMudar={setEditando} trip={viagem} aoExcluir={() => (location.hash = '#/viagens')} />
            <ExpenseFormDialog aberto={!!gastoEdit} aoMudar={(a) => !a && setGastoEdit(undefined)} gasto={gastoEdit} tripId={viagem.id} />
          </>
        )
      })()}
    </Carregavel>
    </div>
  )
}
