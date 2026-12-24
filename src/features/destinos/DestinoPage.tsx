import { rotuloLugar } from "@/lib/destinos"
import { capitalizar } from '@/lib/lugar'
import { ArrowLeft, Plus, TicketsPlane } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { marcarRetornoParaLista } from '@/hooks/use-rolagem-da-lista'
import { useDesktop } from '@/hooks/use-media-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { nomeDaCapa, voltarParaDestinosComTransicao } from '@/lib/transicao'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { destinations, priceLogs, watches } from '@/lib/data/store'
import { formatarMoeda } from '@/lib/finance'
import { historicoDoAlerta } from '@/lib/prices'
import { labels } from '@/lib/types'
import { AlertaCard } from './AlertaCard'
import { AlertaFormDialog } from './AlertaForm'
import { DestinoCapa } from './DestinoCapa'
import { MenuDestino } from './MenuDestino'
import { Simulacao } from './Simulacao'

export function DestinoPage() {
  const { id = '' } = useParams()
  const aba = useSearchParams()[0].get('aba') ?? 'simulacao'
  const navegar = useNavigate()
  const destino = destinations.useRows().find((d) => d.id === id)
  const alertas = watches.useRows().filter((w) => w.destination_id === id)
  const logs = priceLogs.useRows()
  const [novoAlerta, setNovoAlerta] = useState(false)
  const desktop = useDesktop()
  useEffect(() => { marcarRetornoParaLista('destinos') }, [])
  // A foto acompanha a altura das três opções. Ao abrir uma delas (ou outra aba), fica com essa mesma altura, fixa, sem crescer junto com os cards.
  const foto = useRef<HTMLElement>(null)
  const temDestino = !!destino
  useEffect(() => {
    const el = foto.current
    if (!el || !desktop) return
    const ob = new ResizeObserver(() => { if (el.parentElement?.querySelector('[data-testid=opcao-simulacao]')) el.style.setProperty('--altura-da-foto', `${el.offsetHeight}px`) })
    ob.observe(el)
    return () => ob.disconnect()
  }, [desktop, temDestino])

  return (
    <div>
    <Carregavel>
      {!destino ? (
        <EmptyState icone={TicketsPlane} titulo="Destino não encontrado" texto="Ele pode ter sido excluído." acao={<Button variant="outline" asChild><Link to="/destinos">Voltar aos destinos</Link></Button>} />
      ) : (
        <>
          <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2 max-md:hidden"><Link to="/destinos" onClick={(e) => voltarParaDestinosComTransicao(e, navegar)}><ArrowLeft aria-hidden />Destinos</Link></Button>
          <PageHeader titulo={rotuloLugar(destino)} descricao={labels.destinationStatus[destino.status]} />
          <div className="group/destino grid gap-5 md:gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,3fr)_minmax(0,8fr)]">
          <figure ref={foto} data-destino-detalhe className="relative min-w-0 lg:min-h-[34rem]">
            <DestinoCapa destino={destino} zoom={false} prioridade tamanho={desktop ? 'grande' : 'banner'} nomeTransicao={nomeDaCapa(destino.id)} className="h-[30dvh] w-full rounded-xl ring-1 ring-border md:h-72 lg:sticky lg:top-24 lg:h-[min(var(--altura-da-foto,34rem),calc(100dvh-7rem))] min-[82.5rem]:group-has-[[data-testid=opcao-simulacao]]/destino:h-full" />
            {!desktop && <MenuDestino destino={destino} aoExcluir={() => navegar('/destinos')} className="absolute top-2 right-2 size-11 bg-background/70 backdrop-blur" />}
          </figure>
          <div className="min-w-0">
          {(destino.ideal_season || destino.estimated_budget != null || destino.notes) && (
            <div className="mb-5 grid gap-1 text-sm text-muted-foreground">
              {(destino.ideal_season || destino.estimated_budget != null) && <p>{[destino.ideal_season && `Época ideal: ${capitalizar(destino.ideal_season)}`, destino.estimated_budget != null && `Orçamento estimado: ${formatarMoeda(destino.estimated_budget)}`].filter(Boolean).join('. ')}</p>}
              {destino.notes && <p>{destino.notes}</p>}
            </div>
          )}
          <Tabs key={aba} defaultValue={aba} className="min-w-0">
            <div className="mb-6 flex items-center gap-2 max-md:mb-3">
            <TabsList className="max-md:w-full">
              <TabsTrigger value="simulacao" className="min-h-11 md:min-h-8">Simulação</TabsTrigger>
              <TabsTrigger value="passagens" className="min-h-11 md:min-h-8">Passagens{alertas.length > 0 && <Badge variant="secondary" className="ml-2">{alertas.length}</Badge>}</TabsTrigger>
            </TabsList>
            {desktop && <MenuDestino destino={destino} aoExcluir={() => navegar('/destinos')} className="size-9" />}
            </div>

            <TabsContent value="simulacao"><Simulacao destino={destino} /></TabsContent>

            <TabsContent value="passagens" className="grid gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="max-w-xl text-sm text-muted-foreground">Todo dia de manhã o app consulta os preços sozinho, compara com até 3 dias antes e depois e só avisa quando uma boa opção ficar bem abaixo do normal.</p>
                <Button onClick={() => setNovoAlerta(true)}><Plus aria-hidden />Novo alerta</Button>
              </div>
              {alertas.length === 0
                ? <EmptyState icone={TicketsPlane} titulo="Sem alertas de passagem" texto="Criem um alerta para acompanhar o preço do voo." />
                : alertas.map((a) => <AlertaCard key={a.id} alerta={a} historico={historicoDoAlerta(logs, a.id)} registros={logs} />)}
            </TabsContent>
          </Tabs>
          </div>
          </div>
          <AlertaFormDialog aberto={novoAlerta} aoMudar={setNovoAlerta} destino={destino} />
        </>
      )}
    </Carregavel>
    </div>
  )
}
