import { CalendarDays, Luggage, MoreHorizontal, Plus } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useState } from 'react'
import { useNovoPorUrl } from '@/hooks/use-novo'
import { Link, useSearchParams } from 'react-router-dom'
import { Flag, nomePais } from '@/components/Flag'
import { periodoCompacto } from '@/lib/datas'
import { Progress } from '@/components/ui/progress'
import { IconButton } from '@/components/IconButton'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { expenses, trips } from '@/lib/data/store'
import { gastoDaViagem } from '@/lib/finance'
import { labels, type Trip } from '@/lib/types'
import { FatosDaViagem, TotalDoCasal } from './FatosDaViagem'
import { TripFormDialog } from './TripForm'
import { CapaDaViagem } from '@/features/destinos/CapasLigadas'

export function ViagensPage() {
  const lista = trips.useRows()
  const gastos = expenses.useRows()
  const [params, setParams] = useSearchParams()
  const destinoParam = params.get('destino') ?? undefined
  const [novo, setNovo] = useNovoPorUrl()
  const [editando, setEditando] = useState<Trip>()
  const aberto = novo || !!destinoParam

  const proximas = lista.filter((t) => t.status !== 'concluida').sort((a, b) => a.start_date.localeCompare(b.start_date))
  const passadas = lista.filter((t) => t.status === 'concluida').sort((a, b) => b.start_date.localeCompare(a.start_date))

  return (
    <>
      <PageHeader titulo="Viagens" descricao="Cada viagem reúne gastos, orçamento, roteiro e checklist."
        acao={<Button className="max-md:hidden" onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button>} />
      <Carregavel>
        {lista.length === 0 ? (
          <EmptyState icone={Luggage} titulo="Nenhuma viagem por aqui" texto="Crie a primeira viagem para registrar gastos, roteiro e metas." acao={<Button variant="outline" onClick={() => setNovo(true)}>Criar viagem</Button>} />
        ) : (
          <div className="grid gap-8 max-md:pb-20">
            {[['Próximas', proximas], ['Passadas', passadas]].map(([titulo, itens]) => (itens as Trip[]).length > 0 && (
              <section key={titulo as string} aria-labelledby={`s-${titulo}`}>
                <h2 id={`s-${titulo}`} className="mb-3 text-sm font-medium text-muted-foreground">{titulo as string}</h2>
                <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
                  {(itens as Trip[]).map((t) => { const gasto = gastoDaViagem(t, gastos.filter((g) => g.trip_id === t.id)); return (
                    <li key={t.id} className="relative">
                      <Link to={`/viagens/${t.id}`} className="block rounded-xl">
                        <Card className="gap-0 py-0 transition-colors hover:bg-accent/50 md:min-h-[21rem]">
                          <CardContent className="flex gap-3 p-3 sm:gap-4 md:flex-1">
                            <CapaDaViagem viagem={t} tamanho="card" zoom={false} className="min-h-28 w-[88px] shrink-0 self-stretch rounded-lg md:min-h-0 md:w-[42%] md:max-w-96" />
                            <div className="flex min-w-0 flex-1 flex-col gap-3 py-0.5 md:py-3 md:pr-2">
                              <div className="grid gap-1.5 pr-9">
                                {/* Nome, país, divisor e data na mesma linha. O divisor é a borda esquerda da data e o bloco fica recortado: se a data descer, o divisor sobra fora da vista, nunca sozinho. */}
                                <div className="overflow-hidden">
                                  <div className="-ml-3 flex flex-wrap items-center gap-y-0.5">
                                    <p className="min-w-0 pl-3 pr-3 text-base leading-6 font-semibold"><span className="mr-2 inline-block align-middle max-sm:hidden"><Flag code={t.country_code} className="h-4 w-6" /></span>{t.name}<span className="font-normal text-muted-foreground">, {nomePais(t.country_code)}</span></p>
                                    <p className="flex items-center gap-1.5 border-l pl-3 text-sm leading-5 whitespace-nowrap text-muted-foreground"><CalendarDays className="size-4 shrink-0" aria-hidden />{periodoCompacto(t.start_date, t.end_date)}</p>
                                  </div>
                                </div>
                              </div>
                              <FatosDaViagem viagem={t} className="md:border-t md:pt-3" />
                              <div className="grid gap-2 md:mt-auto">
                                <dl className="grid grid-cols-2 gap-x-3 text-sm">
                                  <div className="min-w-0"><dt className="text-muted-foreground">Para o casal</dt><dd className="font-medium tabular-nums"><TotalDoCasal viagem={t} gasto={gasto} /></dd></div>
                                  <div className="min-w-0"><dt className="text-muted-foreground">Gasto</dt><dd className="font-medium tabular-nums"><AnimatedNumber valor={gasto} /></dd></div>
                                </dl>
                                {t.budget > 0 && <Progress value={Math.min(100, (gasto / t.budget) * 100)} aria-label="Gasto em relação ao previsto" />}
                                <Badge variant="secondary" className="w-fit">{labels.tripStatus[t.status]}</Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                      <IconButton label={`Opções de ${t.name}`} className="absolute top-2.5 right-2.5 size-9" onClick={() => setEditando(t)}><MoreHorizontal aria-hidden /></IconButton>
                    </li>
                  )})}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Carregavel>
      <Button className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem+0.75rem)] left-1/2 z-30 h-12 -translate-x-1/2 gap-2 rounded-full px-6 shadow-lg md:hidden" onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button>
      <TripFormDialog aberto={!!editando} aoMudar={(a) => !a && setEditando(undefined)} trip={editando} />
      <TripFormDialog aberto={aberto} aoMudar={(a) => { if (!a) { setNovo(false); if (destinoParam) setParams({}) } }} destinoId={destinoParam} />
    </>
  )
}
