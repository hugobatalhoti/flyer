import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { useDesktop } from '@/hooks/use-media-query'
import { rotuloLugar } from '@/lib/destinos'
import { destinations, memories, trips } from '@/lib/data/store'

const nomes: Record<string, string> = { destinos: 'Destinos', viagens: 'Viagens', metas: 'Metas', mapa: 'Mapa', recordacoes: 'Recordações', config: 'Configurações' }

/** Caminho da tela atual no header: Visão geral > Viagens > Chile 2027. */
export function Migalhas() {
  const { pathname } = useLocation()
  const desktop = useDesktop()
  const viagens = trips.useRows()
  const dests = destinations.useRows()
  const livros = memories.useRows()
  const [secao, id] = pathname.split('/').filter(Boolean)
  const trilha: { rotulo: string; to?: string }[] = []
  if (secao) {
    trilha.push({ rotulo: secao === 'config' && !desktop ? 'Perfil' : (nomes[secao] ?? 'Visão geral'), to: id ? `/${secao}` : undefined })
    if (id) trilha.push({ rotulo: (secao === 'viagens' ? viagens.find((t) => t.id === id)?.name : secao === 'recordacoes' ? livros.find((m) => m.id === id)?.title : ((d) => (d ? rotuloLugar(d) : undefined))(dests.find((x) => x.id === id))) ?? '…' })
  }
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
