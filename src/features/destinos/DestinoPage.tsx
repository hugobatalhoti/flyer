import { rotuloLugar } from "@/lib/destinos"
import { capitalizar } from '@/lib/lugar'
import { ArrowLeft, CalendarDays, Luggage, Plus, TicketsPlane, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { marcarRetornoParaLista } from '@/hooks/use-rolagem-da-lista'
import { useDesktop } from '@/hooks/use-media-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag, nomePais } from '@/components/Flag'
import { nomeDaCapa, voltarParaDestinosComTransicao } from '@/lib/transicao'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { destinations, priceLogs, watches } from '@/lib/data/store'
import { historicoDoAlerta } from '@/lib/prices'
import { labels } from '@/lib/types'
import { AlertaCard } from './AlertaCard'
import { AlertaFormDialog } from './AlertaForm'
import { DestinoCapa } from './DestinoCapa'
import { MenuDestino } from './MenuDestino'

export function DestinoPage() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const destino = destinations.useRows().find((d) => d.id === id)
  const alertas = watches.useRows().filter((w) => w.destination_id === id)
  const logs = priceLogs.useRows()
  const [novoAlerta, setNovoAlerta] = useState(false)
  const desktop = useDesktop()
  useEffect(() => { marcarRetornoParaLista() }, [])

  return (
    <div className="max-md:flex max-md:h-[calc(100dvh-var(--topo)-3rem-var(--reserva-inf))] max-md:flex-col max-md:overflow-hidden">
    <Carregavel>
      {!destino ? (
        <EmptyState icone={TicketsPlane} titulo="Destino não encontrado" texto="Ele pode ter sido excluído." acao={<Button variant="outline" asChild><Link to="/destinos">Voltar aos destinos</Link></Button>} />
      ) : (
        <>
          <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2 max-md:hidden"><Link to="/destinos" onClick={(e) => voltarParaDestinosComTransicao(e, navegar)}><ArrowLeft aria-hidden />Destinos</Link></Button>
          <PageHeader titulo={rotuloLugar(destino)} descricao={labels.destinationStatus[destino.status]}
            acao={desktop ? <MenuDestino destino={destino} aoExcluir={() => navegar('/destinos')} className="size-10" /> : undefined} />
          <div className="grid items-start gap-6 max-md:min-h-0 max-md:flex-1 max-md:grid-rows-[auto_minmax(0,1fr)] max-md:gap-3 lg:grid-cols-2 lg:gap-8">
          <figure data-destino-detalhe className="relative min-w-0 max-md:w-fit max-md:mx-auto">
            <DestinoCapa destino={destino} zoom={false} prioridade nomeTransicao={nomeDaCapa(destino.id)} className="aspect-[4/5] w-full rounded-xl border max-md:mx-auto max-md:h-[36dvh] max-md:w-auto max-md:max-w-full md:max-w-sm" />
            {!desktop && <MenuDestino destino={destino} aoExcluir={() => navegar('/destinos')} className="absolute top-2 right-2 size-11 bg-background/70 backdrop-blur" />}
            {destino.cover_attribution && <figcaption className="mt-1.5 text-xs text-muted-foreground">{destino.cover_attribution}</figcaption>}
          </figure>
          <Tabs defaultValue="detalhes" className="min-w-0 max-md:flex max-md:min-h-0 max-md:flex-col">
            <TabsList className="mb-4 max-md:mb-2 max-md:w-full max-md:shrink-0">
              <TabsTrigger value="detalhes" className="min-h-11 md:min-h-0">Detalhes</TabsTrigger>
              <TabsTrigger value="passagens" className="min-h-11 md:min-h-0">Passagens{alertas.length > 0 && <Badge variant="secondary" className="ml-1.5">{alertas.length}</Badge>}</TabsTrigger>
            </TabsList>

            <TabsContent value="detalhes" className="max-md:min-h-0 max-md:overflow-y-auto">
              <Card>
                <CardContent className="grid gap-4">
                  <div className="flex items-center gap-3"><Flag code={destino.country_code} className="h-5 w-7" /><span>{rotuloLugar(destino)}, {nomePais(destino.country_code)}</span></div>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-4" aria-hidden />Época ideal</dt><dd className="mt-0.5 font-medium">{capitalizar(destino.ideal_season) || 'Qualquer época'}</dd></div>
                    <div><dt className="flex items-center gap-1.5 text-muted-foreground"><Wallet className="size-4" aria-hidden />Orçamento estimado</dt><dd className="mt-0.5 font-medium">{destino.estimated_budget != null ? <AnimatedNumber valor={destino.estimated_budget} /> : 'Sem estimativa'}</dd></div>
                  </dl>
                  {destino.notes && <p className="text-sm">{destino.notes}</p>}
                  <div><Button onClick={() => navegar(`/viagens?destino=${destino.id}`)}><Luggage aria-hidden />Planejar uma viagem</Button></div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="passagens" className="grid gap-4 max-md:min-h-0 max-md:content-start max-md:overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="max-w-xl text-sm text-muted-foreground">Registrem os preços que encontrarem. O app não consulta companhias aéreas sozinho: ele guarda o histórico e avisa quando um preço bate a meta.</p>
                <Button onClick={() => setNovoAlerta(true)}><Plus aria-hidden />Novo alerta</Button>
              </div>
              {alertas.length === 0
                ? <EmptyState icone={TicketsPlane} titulo="Sem alertas de passagem" texto="Cadastre uma rota (ex.: MGF → SCL), a janela de datas e o preço-alvo por pessoa." />
                : alertas.map((a) => <AlertaCard key={a.id} alerta={a} historico={historicoDoAlerta(logs, a.id)} />)}
            </TabsContent>
          </Tabs>
          </div>
          <AlertaFormDialog aberto={novoAlerta} aoMudar={setNovoAlerta} destinationId={destino.id} />
        </>
      )}
    </Carregavel>
    </div>
  )
}
