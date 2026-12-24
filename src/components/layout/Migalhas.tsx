import { Fragment } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { IconButton } from '@/components/IconButton'
import { tituloConfig } from '@/features/config/secoes'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { useDesktop } from '@/hooks/use-media-query'
import { rotuloLugar } from '@/lib/destinos'
import { destinations, memories, trips } from '@/lib/data/store'

const nomes: Record<string, string> = { destinos: 'Destinos', viagens: 'Viagens', metas: 'Metas', mapa: 'Mapa', recordacoes: 'Recordações', config: 'Configurações', acerto: 'Acerto de contas' }

/** Celular: seta de voltar nas telas de detalhe (uma viagem, um livro, uma subpágina do perfil). */
export function VoltarMobile() {
  const { pathname } = useLocation()
  const navegar = useNavigate()
  const partes = pathname.split('/').filter(Boolean)
  if (partes.length < 2 && pathname !== '/acerto') return null
  if (partes[0] === 'recordacoes' && partes.length === 2) return null // o livro tem a própria barra com voltar
  const pai = pathname === '/acerto' ? '/config' : `/${partes[0]}`
  return <IconButton label="Voltar" className="-ml-2 size-11 md:hidden" onClick={() => (window.history.state?.idx > 0 ? navegar(-1) : navegar(pai, { replace: true }))}><ArrowLeft className="size-5" aria-hidden /></IconButton>
}

/** Caminho da tela atual no header: Visão geral > Viagens > Chile 2027. */
export function Migalhas() {
  const { pathname } = useLocation()
  const desktop = useDesktop()
  const viagens = trips.useRows()
  const dests = destinations.useRows()
  const livros = memories.useRows()
  const [secao, id] = pathname.split('/').filter(Boolean)
  const trilha: { rotulo: string; to?: string }[] = []
  const mobile = !desktop
  if (secao) {
    trilha.push({ rotulo: secao === 'config' && mobile ? 'Perfil' : (nomes[secao] ?? 'Visão geral'), to: id ? `/${secao}` : undefined })
    if (id) trilha.push({ rotulo: (secao === 'config' ? tituloConfig(id) : secao === 'viagens' ? viagens.find((t) => t.id === id)?.name : secao === 'recordacoes' ? livros.find((m) => m.id === id)?.title : ((d) => (d ? rotuloLugar(d) : undefined))(dests.find((x) => x.id === id))) ?? '…' })
  }
  if (mobile) return <h1 className="ml-1 min-w-0 truncate text-xl font-semibold tracking-tight">{trilha.length ? trilha[trilha.length - 1].rotulo : 'Visão geral'}</h1>
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className="hidden whitespace-nowrap sm:inline-flex">
          {trilha.length ? <BreadcrumbLink asChild><Link to="/">Visão geral</Link></BreadcrumbLink> : <BreadcrumbPage>Visão geral</BreadcrumbPage>}
        </BreadcrumbItem>
        {trilha.map((t, i) => (
          <Fragment key={t.rotulo}>
            <BreadcrumbSeparator className="hidden sm:block" />
            <BreadcrumbItem className={i < trilha.length - 1 ? 'hidden whitespace-nowrap sm:inline-flex' : 'min-w-0'}>
              {t.to ? <BreadcrumbLink asChild><Link to={t.to}>{t.rotulo}</Link></BreadcrumbLink> : <BreadcrumbPage className="truncate">{t.rotulo}</BreadcrumbPage>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
