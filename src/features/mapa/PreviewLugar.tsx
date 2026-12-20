import { Slot } from 'radix-ui'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag, nomePais } from '@/components/Flag'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card'
import { DestinoCapa } from '@/features/destinos/DestinoCapa'
import { useMediaQuery } from '@/hooks/use-media-query'
import { miniaturaDe } from '@/lib/data/recordacoes'
import { destinations, memories, memoryPhotos, trips } from '@/lib/data/store'
import { escolherFotoDoAlbum, previaDoLugar, type Filtro, type Medida } from '@/lib/recordacoes'
import type { MemoryPhoto } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * Sem capa no destino: escolhe uma foto do álbum daquele lugar. Mede as miniaturas (leves) e fica com a melhor horizontal;
 * o resultado depende só das fotos, então é sempre a mesma. Devolve null enquanto mede ou se não houver nada.
 */
function useFotoDoAlbum(fotos: MemoryPhoto[]): string | null {
  const chave = fotos.map((f) => f.id).join('|')
  const [medidas, setMedidas] = useState<{ chave: string; m: Record<string, Medida | null> }>({ chave: '', m: {} })
  const candidatas = useMemo(() => fotos.slice(0, 12), [chave]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!candidatas.length) return
    let vivo = true
    void Promise.all(candidatas.map((f) => new Promise<[string, Medida | null]>((ok) => {
      const i = new Image()
      i.onload = () => ok([f.id, { largura: i.naturalWidth, altura: i.naturalHeight }])
      i.onerror = () => ok([f.id, null])
      i.src = miniaturaDe(f)
    }))).then((pares) => { if (vivo) setMedidas({ chave, m: Object.fromEntries(pares) }) })
    return () => { vivo = false }
  }, [candidatas, chave])
  if (medidas.chave !== chave) return null
  return escolherFotoDoAlbum(candidatas.map((f) => ({ item: f.url, medida: medidas.m[f.id] ?? null })))
}

/** Tudo o que o cartão mostra, igual no desktop (hover) e no celular (folha). */
function usePrevia(filtro: Filtro) {
  const livros = memories.useRows(), fotos = memoryPhotos.useRows(), viagens = trips.useRows(), dests = destinations.useRows()
  const p = previaDoLugar(livros, fotos, viagens, dests, filtro)
  const doAlbum = useFotoDoAlbum(p.doAlbum)
  return { ...p, doAlbum }
}

/** Imagem do cartão: a capa do destino; sem capa, uma foto do álbum; sem nada, nenhuma imagem. */
function ImagemDoCartao({ prev, titulo, code, className }: { prev: ReturnType<typeof usePrevia>; titulo: string; code: string; className?: string }) {
  if (prev.destino?.cover_url) return <DestinoCapa destino={prev.destino} tamanho="card" zoom={false} className={cn('aspect-[4/3] w-full rounded-md', className)} alt={`Foto de ${titulo}, ${nomePais(code)}`} />
  if (prev.doAlbum) return <div className={cn('relative aspect-[4/3] w-full overflow-hidden rounded-md bg-muted', className)}><img src={prev.doAlbum} alt={`Foto de ${titulo}, ${nomePais(code)}`} loading="lazy" decoding="async" className="size-full object-cover" /></div>
  return null
}

const textoQuantidade = (n: number) => (n === 0 ? 'Nenhuma recordação ainda' : `${n} ${n === 1 ? 'recordação' : 'recordações'}`)

/** Cartão do desktop (passar o mouse): bandeira e nome, imagem, quantas recordações e o botão para a estante do lugar. */
function Conteudo({ filtro, titulo, code }: { filtro: Filtro; titulo: string; code: string }) {
  const prev = usePrevia(filtro)
  const ver = filtro.lugar ? `/recordacoes?lugar=${encodeURIComponent(filtro.lugar)}` : `/recordacoes?pais=${code}`
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2"><Flag code={code} className="h-4 w-6" /><p className="min-w-0 truncate font-medium">{titulo}</p></div>
      <ImagemDoCartao prev={prev} titulo={titulo} code={code} />
      <p className="text-sm text-muted-foreground">{textoQuantidade(prev.quantidade)}</p>
      <Button asChild size="sm" variant="outline"><Link to={ver}>Ver recordações</Link></Button>
    </div>
  )
}

/** Folha inferior compacta do celular: imagem, nome, país e a ação para abrir o destino. */
function Folha({ filtro, titulo, code, aberto, aoMudar }: { filtro: Filtro; titulo: string; code: string; aberto: boolean; aoMudar: (a: boolean) => void }) {
  const prev = usePrevia(filtro)
  const ver = filtro.lugar ? `/recordacoes?lugar=${encodeURIComponent(filtro.lugar)}` : `/recordacoes?pais=${code}`
  const imagem = <ImagemDoCartao prev={prev} titulo={titulo} code={code} className="aspect-[16/9] rounded-lg" />
  return (
    <Drawer open={aberto} onOpenChange={aoMudar}>
      <DrawerContent className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <DrawerHeader className="px-0 text-left">
          <DrawerTitle className="flex items-center gap-2"><Flag code={code} className="h-4 w-6" />{titulo}</DrawerTitle>
          <DrawerDescription>{nomePais(code)} · {textoQuantidade(prev.quantidade)}</DrawerDescription>
        </DrawerHeader>
        {imagem}
        <div className={cn('grid gap-2', imagem && 'mt-3')}>
          {prev.destino && <Button asChild className="h-11"><Link to={`/destinos/${prev.destino.id}`}>Abrir destino</Link></Button>}
          <Button asChild variant={prev.destino ? 'outline' : 'default'} className="h-11"><Link to={ver}>Ver recordações</Link></Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

type Props = { filtro: Filtro; titulo: string; code: string; children: ReactNode; /** Só no desktop (passar o mouse); no toque não abre nada. */ somenteMouse?: boolean }

/** Envolve um marcador ou linha: cartão ao passar o mouse (desktop) ou folha inferior ao tocar (celular). */
export function ComPreview({ filtro, titulo, code, children, somenteMouse }: Props) {
  const mouse = useMediaQuery('(hover: hover) and (pointer: fine)')
  const [aberto, setAberto] = useState(false)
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
    <>
      <Slot.Root onClick={() => setAberto(true)}>{children}</Slot.Root>
      {aberto && <Folha filtro={filtro} titulo={titulo} code={code} aberto={aberto} aoMudar={setAberto} />}
    </>
  )
}
