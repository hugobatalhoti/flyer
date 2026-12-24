import { CalendarDays, Compass, Plus, SearchX, Wallet } from 'lucide-react'
import { useRolagemDaLista } from '@/hooks/use-rolagem-da-lista'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { capitalizar } from '@/lib/lugar'
import { abrirDestinoComTransicao, capaVoltando, limparCapaVoltando, nomeDaCapa } from '@/lib/transicao'
import { useNovoPorUrl } from '@/hooks/use-novo'
import { useDesktop } from '@/hooks/use-media-query'
import { Flag, nomePais } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useAuth } from '@/lib/auth'
import { destinations } from '@/lib/data/store'
import { contarFiltros, filtrarDestinos, filtrosVazios, rotuloLugar, type FiltrosDestinos } from '@/lib/destinos'
import { formatarMoeda } from '@/lib/finance'
import { labels, type Destination } from '@/lib/types'
import { DestinoCapa } from './DestinoCapa'
import { DestinoFormDialog } from './DestinoForm'
import { MenuDestino } from './MenuDestino'
import { OpcoesDestinos, type Visao } from './OpcoesDestinos'

/** Modo de visualização salvo por pessoa neste aparelho. */
function useVisao(pessoa: string | null) {
  const chave = `flyer:destinos-visao:${pessoa ?? 'local'}`
  const [, atualizar] = useState(0)
  const v = localStorage.getItem(chave)
  if (v === 'galeria') localStorage.setItem(chave, 'quadro') // a Galeria foi removida: quem tinha escolhido passa para o Quadro
  const visao: Visao = v === 'lista' ? 'lista' : 'quadro'
  return [visao, (n: Visao) => { localStorage.setItem(chave, n); atualizar((x) => x + 1) }] as const
}

/** Os filtros ficam lembrados enquanto o app está aberto (sessionStorage): sair da tela e voltar não perde nada. */
function useFiltrosDaSessao() {
  const [f, setF] = useState<FiltrosDestinos>(() => { try { return { ...filtrosVazios, ...JSON.parse(sessionStorage.getItem('flyer:destinos-filtros') ?? '{}') } } catch { return filtrosVazios } })
  useEffect(() => { sessionStorage.setItem('flyer:destinos-filtros', JSON.stringify(f)) }, [f])
  return [f, setF] as const
}

/** Época e orçamento aparecem sempre; sem dado, mostram "Qualquer época" e "Sem estimativa". */
const Info = ({ d }: { d: Destination }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
    <span className="flex items-center gap-2"><CalendarDays className="size-4" aria-hidden /><span className="sr-only">Época ideal: </span>{capitalizar(d.ideal_season) || 'Qualquer época'}</span>
    <span className="flex items-center gap-2"><Wallet className="size-4" aria-hidden /><span className="sr-only">Orçamento estimado: </span>{d.estimated_budget != null ? <AnimatedNumber valor={d.estimated_budget} /> : 'Sem estimativa'}</span>
  </div>
)
/** O link cobre o card inteiro (after:absolute) e o menu ⋯ fica por cima, sem aninhar botão dentro de link. */
const carregarDestino = () => import('@/features/destinos/DestinoPage')
const LinkCard = ({ d }: { d: Destination }) => { const navegar = useNavigate(); return <Link to={`/destinos/${d.id}`} onClick={(e) => abrirDestinoComTransicao(e, d.id, navegar, carregarDestino)} onPointerEnter={() => void carregarDestino()} className="outline-none after:absolute after:inset-0 after:z-[1] after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">{rotuloLugar(d)}<span className="sr-only">, {nomePais(d.country_code)}</span></Link> }

function Quadro({ lista, carrossel }: { lista: Destination[]; carrossel: boolean }) {
  return (
    <ul data-rolagem className={carrossel ? '-mx-4 flex h-full snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
      {lista.map((d) => (
        <li key={d.id} className={carrossel ? 'h-full w-[86%] shrink-0 snap-center' : undefined}>
          <Card className="group/capa relative h-full gap-0 overflow-hidden py-0 transition-colors hover:bg-accent/40">
            <DestinoCapa destino={d} className={carrossel ? 'min-h-0 flex-1' : 'aspect-video'} nomeTransicao={capaVoltando() === d.id ? nomeDaCapa(d.id) : undefined} />
            <MenuDestino destino={d} className="absolute top-2 right-2 rounded-dentro" />
            <CardContent className={carrossel ? 'grid shrink-0 gap-3 p-4' : 'grid gap-3 p-5'}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Flag code={d.country_code} className="h-5 w-7" />
                  <div className="min-w-0"><p className="truncate font-semibold"><LinkCard d={d} /></p><p className="truncate text-sm text-muted-foreground">{nomePais(d.country_code)}</p></div>
                </div>
                <Badge variant="secondary">{labels.destinationStatus[d.status]}</Badge>
              </div>
              <Info d={d} />
              {d.notes && <p className="line-clamp-2 text-sm">{d.notes}</p>}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}

function Lista({ lista }: { lista: Destination[] }) {
  const navegar = useNavigate()
  return (
    <div className="rounded-xl ring-1 ring-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24"><span className="sr-only">Foto</span></TableHead><TableHead>Cidade</TableHead><TableHead className="hidden md:table-cell">País</TableHead><TableHead>Status</TableHead>
            <TableHead className="hidden sm:table-cell">Época ideal</TableHead><TableHead className="hidden text-right sm:table-cell">Orçamento</TableHead><TableHead className="w-12"><span className="sr-only">Opções</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lista.map((d) => (
            <TableRow key={d.id} className="relative">
              <TableCell>
                <HoverCard openDelay={150}>
                  <HoverCardTrigger asChild><Link to={`/destinos/${d.id}`} tabIndex={-1} aria-hidden className="relative z-[2] block w-fit" onClick={(e) => abrirDestinoComTransicao(e, d.id, navegar, carregarDestino)}><DestinoCapa destino={d} zoom={false} className="aspect-video h-12 rounded-md" nomeTransicao={capaVoltando() === d.id ? nomeDaCapa(d.id) : undefined} /></Link></HoverCardTrigger>
                  <HoverCardContent side="right" className="hidden w-72 p-1 md:block"><DestinoCapa destino={d} zoom={false} className="aspect-video rounded-md" /></HoverCardContent>
                </HoverCard>
              </TableCell>
              <TableCell className="font-medium"><span className="flex items-center gap-2"><Flag code={d.country_code} /><LinkCard d={d} /></span></TableCell>
              <TableCell className="hidden md:table-cell">{nomePais(d.country_code)}</TableCell>
              <TableCell><Badge variant="secondary">{labels.destinationStatus[d.status]}</Badge></TableCell>
              <TableCell className="hidden sm:table-cell">{capitalizar(d.ideal_season) || 'Qualquer época'}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{d.estimated_budget != null ? formatarMoeda(d.estimated_budget) : 'Sem estimativa'}</TableCell>
              <TableCell><MenuDestino destino={d} className="size-8" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function DestinosPage() {
  const desktop = useDesktop()
  const { pessoa } = useAuth()
  const lista = destinations.useRows()
  const [visao, setVisao] = useVisao(pessoa)
  const [f, setF] = useFiltrosDaSessao()
  const [novo, setNovo] = useNovoPorUrl()
  const visiveis = useMemo(() => filtrarDestinos(lista, f), [lista, f])
  const paises = useMemo(() => [...new Set(lista.map((d) => d.country_code))].sort((a, b) => nomePais(a).localeCompare(nomePais(b), 'pt-BR')), [lista])
  const nFiltros = contarFiltros(f)
  const raiz = useRolagemDaLista(visiveis.length > 0)
  const [, redesenhar] = useState(0)
  // a foto que acabou de voltar para o card perde o nome de transição depois de pousar
  useEffect(() => { if (!capaVoltando()) return; const t = setTimeout(() => { limparCapaVoltando(); redesenhar((x) => x + 1) }, 800); return () => clearTimeout(t) }, [])
  const mudar = (p: Partial<FiltrosDestinos>) => setF((x) => ({ ...x, ...p }))

  return (
    <div ref={raiz} className="flex flex-col max-md:h-[calc(100dvh-var(--topo)-3rem-var(--reserva-inf))] max-md:overflow-hidden">
      <PageHeader compacto titulo="Destinos" descricao={desktop ? 'Os lugares que vocês sonham em conhecer.' : undefined}
        acao={<div className="flex items-center justify-end gap-2 max-md:hidden"><Button onClick={() => setNovo(true)}><Plus aria-hidden />Novo destino</Button>{lista.length > 0 && <OpcoesDestinos visao={visao} aoVisao={setVisao} f={f} aoFiltros={mudar} paises={paises} />}</div>} />
      <Carregavel>
        {lista.length === 0 ? (
          <EmptyState icone={Compass} titulo="Lista de desejos vazia" texto="Adicione os lugares que sonham em conhecer." acao={<Button variant="outline" onClick={() => setNovo(true)}>Adicionar o primeiro</Button>} />
        ) : visiveis.length === 0 ? (
          <EmptyState icone={SearchX} titulo="Nenhum destino com esses filtros" texto={f.status.length === 0 ? 'Por padrão só aparecem os destinos ativos. Marque “Visitado” em Status para ver os que já conheceram.' : 'Ajuste ou limpe os filtros para ver mais destinos.'} acao={nFiltros > 0 ? <Button variant="outline" onClick={() => mudar({ status: [], pais: "todos", mes: "todos" })}>Limpar filtros</Button> : undefined} />
        ) : visao === 'quadro' ? <div className="min-h-0 flex-1 max-md:pb-[4.5rem]"><Quadro lista={visiveis} carrossel={!desktop} /></div> : <div data-rolagem className="min-h-0 flex-1 max-md:overflow-y-auto"><Lista lista={visiveis} /></div>}
      </Carregavel>
      {/* Celular: o botão flutuante de Viagens, com os filtros ao lado */}
      <div className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem+0.75rem)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 md:hidden">
        <Button className="h-12 gap-2 rounded-full px-6 shadow-lg" onClick={() => setNovo(true)}><Plus aria-hidden />Novo destino</Button>
        {lista.length > 0 && <OpcoesDestinos flutuante visao={visao} aoVisao={setVisao} f={f} aoFiltros={mudar} paises={paises} />}
      </div>
      <DestinoFormDialog aberto={novo} aoMudar={setNovo} />
    </div>
  )
}
