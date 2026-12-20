import { type ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag } from '@/components/Flag'
import { Button } from '@/components/ui/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useMediaQuery } from '@/hooks/use-media-query'
import { destinations, memories, memoryPhotos, trips } from '@/lib/data/store'
import { previaDoLugar, type Filtro } from '@/lib/recordacoes'
import { cn } from '@/lib/utils'

const INTERVALO_MS = 2500

/** Fotos que se alternam com fade a cada ~2,5 s. Todas ficam carregadas desde o início (sem piscar); com "reduzir movimento" só a primeira aparece. */
function Fotos({ urls, alt }: { urls: string[]; alt: string }) {
  const [atual, setAtual] = useState(0)
  useEffect(() => {
    if (urls.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setAtual((x) => (x + 1) % urls.length), INTERVALO_MS)
    return () => clearInterval(t)
  }, [urls])
  useEffect(() => { for (const u of urls) { const i = new Image(); i.src = u } }, [urls])
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-muted">
      {urls.map((u, i) => <img key={u} src={u} alt={i === atual ? alt : ''} aria-hidden={i !== atual} decoding="async" className={cn('absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none', i === atual ? 'opacity-100' : 'opacity-0')} />)}
    </div>
  )
}

/** Conteúdo da pré-visualização: bandeira e nome, quantas recordações, fotos (ou a capa do destino) e o botão para abrir a estante daquele lugar. */
function Conteudo({ filtro, titulo, code }: { filtro: Filtro; titulo: string; code: string }) {
  const livros = memories.useRows(), fotos = memoryPhotos.useRows(), viagens = trips.useRows(), dests = destinations.useRows()
  const p = previaDoLugar(livros, fotos, viagens, dests, filtro)
  const urls = p.fotos.length ? p.fotos : p.capa ? [p.capa] : []
  const destino = filtro.lugar ? `/recordacoes?lugar=${encodeURIComponent(filtro.lugar)}` : `/recordacoes?pais=${code}`
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2"><Flag code={code} className="h-4 w-6" /><p className="min-w-0 truncate font-medium">{titulo}</p></div>
      {urls.length ? <Fotos urls={urls} alt={`Fotos de ${titulo}`} /> : <div className="grid aspect-[4/3] place-items-center rounded-md bg-muted text-sm text-muted-foreground">Sem fotos ainda</div>}
      <p className="text-sm text-muted-foreground">{p.quantidade === 0 ? 'Nenhuma recordação ainda' : `${p.quantidade} ${p.quantidade === 1 ? 'recordação' : 'recordações'}`}</p>
      <Button asChild size="sm" variant="outline"><Link to={destino}>Ver recordações</Link></Button>
    </div>
  )
}

type Props = { filtro: Filtro; titulo: string; code: string; children: ReactNode; /** Só no desktop (passar o mouse); no toque não abre nada. */ somenteMouse?: boolean }

/** Envolve um marcador ou linha: HoverCard no desktop (mouse) e Popover no toque. */
export function ComPreview({ filtro, titulo, code, children, somenteMouse }: Props) {
  const mouse = useMediaQuery('(hover: hover) and (pointer: fine)')
  if (mouse) {
    return (
      <HoverCard openDelay={150} closeDelay={150}>
        <HoverCardTrigger asChild>{children}</HoverCardTrigger>
        <HoverCardContent side="top" collisionPadding={12} className="w-64"><Conteudo filtro={filtro} titulo={titulo} code={code} /></HoverCardContent>
      </HoverCard>
    )
  }
  if (somenteMouse) return <>{children}</>
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="top" collisionPadding={12} className="w-[min(16rem,calc(100vw-2rem))]"><Conteudo filtro={filtro} titulo={titulo} code={code} /></PopoverContent>
    </Popover>
  )
}
