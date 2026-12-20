import { CalendarDays, Compass, Luggage, MoreHorizontal, Plus } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useState } from 'react'
import { useNovoPorUrl } from '@/hooks/use-novo'
import { Link, useSearchParams } from 'react-router-dom'
import { Flag, nomePais } from '@/components/Flag'
import { IconButton } from '@/components/IconButton'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { expenses, trips } from '@/lib/data/store'
import { formatarData, gastoDaViagem } from '@/lib/finance'
import { labels, type Trip } from '@/lib/types'
import { TripFormDialog } from './TripForm'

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
        acao={<div className="flex items-center gap-2 max-md:w-full"><Button className="max-md:h-11 max-md:flex-1" onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button><Button variant="outline" className="max-md:h-11 max-md:flex-1" asChild><Link to="/destinos"><Compass aria-hidden />Destinos</Link></Button></div>} />
      <Carregavel>
        {lista.length === 0 ? (
          <EmptyState icone={Luggage} titulo="Nenhuma viagem por aqui" texto="Crie a primeira viagem para registrar gastos, roteiro e metas." acao={<Button variant="outline" onClick={() => setNovo(true)}>Criar viagem</Button>} />
        ) : (
          <div className="grid gap-8">
            {[['Próximas', proximas], ['Passadas', passadas]].map(([titulo, itens]) => (itens as Trip[]).length > 0 && (
              <section key={titulo as string} aria-labelledby={`s-${titulo}`}>
                <h2 id={`s-${titulo}`} className="mb-3 text-sm font-medium text-muted-foreground">{titulo as string}</h2>
                <ul className="grid gap-3 md:grid-cols-2">
                  {(itens as Trip[]).map((t) => (
                    <li key={t.id} className="relative">
                      <Link to={`/viagens/${t.id}`} className="block rounded-xl">
                        <Card className="transition-colors hover:bg-accent/50">
                          <CardContent className="flex items-center gap-3">
                            <Flag code={t.country_code} className="h-5 w-7" />
                            <div className="grid min-w-0 flex-1 gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold">{t.name}</p>
                                <Badge variant="secondary">{labels.tripStatus[t.status]}</Badge>
                              </div>
                              <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays className="size-4" aria-hidden />{formatarData(t.start_date)} a {formatarData(t.end_date)} · {nomePais(t.country_code)}</p>
                              <p className="text-sm">Gasto <AnimatedNumber valor={gastoDaViagem(t, gastos.filter((g) => g.trip_id === t.id))} />{t.budget > 0 && <span className="text-muted-foreground"> de <AnimatedNumber valor={t.budget} /> previstos</span>}</p>
                            </div>
                            <span className="size-11 shrink-0" aria-hidden />
                          </CardContent>
                        </Card>
                      </Link>
                      <IconButton label={`Opções de ${t.name}`} className="absolute top-1/2 right-3 -translate-y-1/2" onClick={() => setEditando(t)}><MoreHorizontal aria-hidden /></IconButton>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Carregavel>
      <TripFormDialog aberto={!!editando} aoMudar={(a) => !a && setEditando(undefined)} trip={editando} />
      <TripFormDialog aberto={aberto} aoMudar={(a) => { if (!a) { setNovo(false); if (destinoParam) setParams({}) } }} destinoId={destinoParam} />
    </>
  )
}
