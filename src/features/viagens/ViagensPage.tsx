import { CalendarDays, HandCoins, Luggage, MoreHorizontal, Plus } from 'lucide-react'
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { usePeople } from '@/hooks/use-people'
import { expenses, settlements, trips } from '@/lib/data/store'
import { calcularSaldo, formatarData, gastoDaViagem, hojeISO } from '@/lib/finance'
import { labels, type Trip } from '@/lib/types'
import { TripFormDialog } from './TripForm'

export function ViagensPage() {
  const lista = trips.useRows()
  const gastos = expenses.useRows()
  const acertos = settlements.useRows()
  const pessoas = usePeople()
  const [params, setParams] = useSearchParams()
  const destinoParam = params.get('destino') ?? undefined
  const [novo, setNovo] = useNovoPorUrl()
  const [editando, setEditando] = useState<Trip>()
  const aberto = novo || !!destinoParam
  const saldo = calcularSaldo(gastos, acertos)

  const proximas = lista.filter((t) => t.status !== 'concluida').sort((a, b) => a.start_date.localeCompare(b.start_date))
  const passadas = lista.filter((t) => t.status === 'concluida').sort((a, b) => b.start_date.localeCompare(a.start_date))

  function quitarGeral() {
    if (!saldo) return
    settlements.insert({ trip_id: null, from_person: saldo.devedor, to_person: saldo.credor, amount: saldo.valor, paid_on: hojeISO() })
  }

  return (
    <>
      <PageHeader titulo="Viagens" descricao="Cada viagem reúne gastos, acerto de contas, orçamento, meta, roteiro e checklist."
        acao={<Button onClick={() => setNovo(true)}><Plus aria-hidden />Nova viagem</Button>} />
      <Carregavel>
        {saldo && (
          <Card className="mb-6">
            <CardHeader>
              <CardDescription>Acerto de contas geral (todas as viagens)</CardDescription>
              <CardTitle className="text-2xl"><AnimatedNumber valor={saldo.valor} /></CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">{pessoas[saldo.devedor]} deve a {pessoas[saldo.credor]}.</p>
              <Button variant="outline" onClick={quitarGeral}><HandCoins aria-hidden />Marcar como pago</Button>
            </CardContent>
          </Card>
        )}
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
