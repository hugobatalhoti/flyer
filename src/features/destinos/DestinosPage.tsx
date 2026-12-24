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
import { useVisao } from '@/components/PainelDeOpcoes'
import { CardComFoto, linhaDeInfo, linkQueCobre, Quadro, TelaDeCards } from '@/components/Vitrine'
import { Carregavel, EmptyState } from '@/components/States'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { OpcoesDestinos } from './OpcoesDestinos'

/** Os filtros ficam lembrados enquanto o app está aberto (sessionStorage): sair da tela e voltar não perde nada. */
function useFiltrosDaSessao() {
  const [f, setF] = useState<FiltrosDestinos>(() => { try { return { ...filtrosVazios, ...JSON.parse(sessionStorage.getItem('flyer:destinos-filtros') ?? '{}') } } catch { return filtrosVazios } })
  useEffect(() => { sessionStorage.setItem('flyer:destinos-filtros', JSON.stringify(f)) }, [f])
  return [f, setF] as const
}

/** Época e orçamento aparecem sempre; sem dado, mostram "Qualquer época" e "Sem estimativa". */
const Info = ({ d, selo }: { d: Destination; /** No celular o status fica aqui, à direita: assim o nome e o país cabem em uma linha */ selo?: string }) => (
  <div className="flex items-start justify-between gap-3"><div className={linhaDeInfo}>
    <span className="flex items-center gap-2"><CalendarDays className="size-4" aria-hidden /><span className="sr-only">Época ideal: </span>{capitalizar(d.ideal_season) || 'Qualquer época'}</span>
    <span className="flex items-center gap-2"><Wallet className="size-4" aria-hidden /><span className="sr-only">Orçamento estimado: </span>{d.estimated_budget != null ? <AnimatedNumber valor={d.estimated_budget} /> : 'Sem estimativa'}</span>
  </div>{selo && <Badge variant="secondary">{selo}</Badge>}</div>
)
/** O link cobre o card inteiro (after:absolute) e o menu ⋯ fica por cima, sem aninhar botão dentro de link. */
const carregarDestino = () => import('@/features/destinos/DestinoPage')
const LinkCard = ({ d }: { d: Destination }) => { const navegar = useNavigate(); return <Link to={`/destinos/${d.id}`} onClick={(e) => abrirDestinoComTransicao(e, d.id, navegar, carregarDestino)} onPointerEnter={() => void carregarDestino()} className={linkQueCobre}>{rotuloLugar(d)}</Link> }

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
              <TableCell className="font-medium"><span className="flex items-center gap-2"><Flag code={d.country_code} /><LinkCard d={d} /><span className="sr-only md:hidden">{nomePais(d.country_code)}</span></span></TableCell>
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
  const [visao, setVisao] = useVisao('destinos', pessoa)
  const [f, setF] = useFiltrosDaSessao()
  const [novo, setNovo] = useNovoPorUrl()
  const visiveis = useMemo(() => filtrarDestinos(lista, f), [lista, f])
  const paises = useMemo(() => [...new Set(lista.map((d) => d.country_code))].sort((a, b) => nomePais(a).localeCompare(nomePais(b), 'pt-BR')), [lista])
  const nFiltros = contarFiltros(f)
  const raiz = useRolagemDaLista('destinos', visiveis.length > 0)
  const [, redesenhar] = useState(0)
  // a foto que acabou de voltar para o card perde o nome de transição depois de pousar
  useEffect(() => { if (!capaVoltando()) return; const t = setTimeout(() => { limparCapaVoltando(); redesenhar((x) => x + 1) }, 800); return () => clearTimeout(t) }, [])
  const mudar = (p: Partial<FiltrosDestinos>) => setF((x) => ({ ...x, ...p }))

  return (
    <TelaDeCards raiz={raiz}
      topo={<PageHeader compacto titulo="Destinos" descricao={desktop ? 'Os lugares que vocês sonham em conhecer.' : undefined}
        acao={<div className="flex items-center justify-end gap-2 max-md:hidden"><Button onClick={() => setNovo(true)}><Plus aria-hidden />Novo destino</Button>{lista.length > 0 && <OpcoesDestinos visao={visao} aoVisao={setVisao} f={f} aoFiltros={mudar} paises={paises} />}</div>} />}
      acoes={<>
        <Button className="h-12 gap-2 rounded-full px-6 shadow-lg" onClick={() => setNovo(true)}><Plus aria-hidden />Novo destino</Button>
        {lista.length > 0 && <OpcoesDestinos flutuante visao={visao} aoVisao={setVisao} f={f} aoFiltros={mudar} paises={paises} />}
      </>}>
      <Carregavel>
        {lista.length === 0 ? (
          <EmptyState icone={Compass} titulo="Lista de desejos vazia" texto="Adicione os lugares que sonham em conhecer." acao={<Button variant="outline" onClick={() => setNovo(true)}>Adicionar o primeiro</Button>} />
        ) : visiveis.length === 0 ? (
          <EmptyState icone={SearchX} titulo="Nenhum destino com esses filtros" texto={f.status.length === 0 ? 'Por padrão só aparecem os destinos ativos. Marque “Visitado” em Status para ver os que já conheceram.' : 'Ajuste ou limpe os filtros para ver mais destinos.'} acao={nFiltros > 0 ? <Button variant="outline" onClick={() => mudar({ status: [], pais: "todos", mes: "todos" })}>Limpar filtros</Button> : undefined} />
        ) : visao === 'quadro' ? (
          <Quadro carrossel={!desktop}>
            {visiveis.map((d) => (
              <CardComFoto key={d.id} carrossel={!desktop} pais={d.country_code} link={<LinkCard d={d} />} selo={desktop ? labels.destinationStatus[d.status] : undefined} menu={<MenuDestino destino={d} className="absolute top-2 right-2 rounded-dentro" />}
                foto={(c) => <DestinoCapa destino={d} className={c} nomeTransicao={capaVoltando() === d.id ? nomeDaCapa(d.id) : undefined} />}>
                <Info d={d} selo={desktop ? undefined : labels.destinationStatus[d.status]} />
                {d.notes && <p className="line-clamp-2 text-sm">{d.notes}</p>}
              </CardComFoto>
            ))}
          </Quadro>
        ) : <div data-rolagem className="min-h-0 flex-1 max-md:overflow-y-auto"><Lista lista={visiveis} /></div>}
      </Carregavel>
      <DestinoFormDialog aberto={novo} aoMudar={setNovo} />
    </TelaDeCards>
  )
}
