import { Check, LayoutGrid, List, MoreHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useDesktop } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'
import { useTravarRolagem } from '@/lib/viewport'

export type Visao = 'quadro' | 'lista'

/** Modo de visualização salvo por pessoa neste aparelho. */
export function useVisao(tela: 'destinos' | 'viagens', pessoa: string | null) {
  const chave = `flyer:${tela}-visao:${pessoa ?? 'local'}`
  const [, atualizar] = useState(0)
  const v = localStorage.getItem(chave)
  if (v === 'galeria') localStorage.setItem(chave, 'quadro') // a Galeria foi removida: quem tinha escolhido passa para o Quadro
  const visao: Visao = v === 'lista' ? 'lista' : 'quadro'
  return [visao, (n: Visao) => { localStorage.setItem(chave, n); atualizar((x) => x + 1) }] as const
}

export const tituloDoGrupo = 'text-xs font-semibold tracking-wide text-muted-foreground uppercase'
function Opcao({ rotulo, marcado, aoEscolher, icone }: { rotulo: string; marcado: boolean; aoEscolher: () => void; icone?: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={marcado} onClick={aoEscolher} className={cn('flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:bg-accent active:bg-accent', marcado && 'font-medium')}>
      {icone && <span className="text-muted-foreground [&_svg]:size-4" aria-hidden>{icone}</span>}
      <span className="flex-1">{rotulo}</span>
      <Check className={cn('size-4', marcado ? 'opacity-100' : 'opacity-0')} aria-hidden />
    </button>
  )
}
export function GrupoDeOpcoes<T extends string>({ titulo, opcoes, valor, aoMudar }: { titulo: string; opcoes: readonly (readonly [T, string, ReactNode?])[]; valor: T; aoMudar: (v: T) => void }) {
  return (
    <section aria-label={titulo} className="grid gap-1">
      <h3 className={tituloDoGrupo}>{titulo}</h3>
      <div role="radiogroup" aria-label={titulo} className="divide-y overflow-hidden rounded-xl ring-1 ring-border">
        {opcoes.map(([v, rotulo, icone]) => <Opcao key={v} rotulo={rotulo} icone={icone} marcado={valor === v} aoEscolher={() => aoMudar(v)} />)}
      </div>
    </section>
  )
}
export const opcoesDeVisao = [['quadro', 'Quadro', <LayoutGrid key="q" />], ['lista', 'Lista', <List key="l" />]] as const

/**
 * Um único botão (três pontos) com tudo de visualização, ordem e filtros. As escolhas só valem ao tocar em Aplicar.
 * Celular: folha de baixo. Computador: janela ancorada no botão.
 */
export function PainelDeOpcoes<R>({ titulo, atual, padrao, alterado, aoAplicar, flutuante, children }: { titulo: string; atual: R; padrao: R; alterado: boolean; aoAplicar: (r: R) => void; flutuante?: boolean; children: (r: R, mudar: (p: Partial<R>) => void) => ReactNode }) {
  const desktop = useDesktop()
  const [aberto, setAberto] = useState(false)
  const [r, setR] = useState<R>(atual)
  useTravarRolagem(aberto && !desktop)
  const abrir = (a: boolean) => { if (a) setR(atual); setAberto(a) }
  const aplicar = (x: R) => { aoAplicar(x); setAberto(false) }
  const conteudo = <div className="grid gap-4">{children(r, (p) => setR((x) => ({ ...x, ...p })))}</div>
  const botoes = (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" className="h-11" onClick={() => aplicar(padrao)}>Limpar</Button>
      <Button className="h-11" onClick={() => aplicar(r)}>Aplicar</Button>
    </div>
  )
  const gatilho = (
    <Button type="button" variant="outline" size="icon" aria-label={alterado ? 'Visualização, ordem e filtros (alterados)' : 'Visualização, ordem e filtros'} className={cn('relative size-11 shrink-0 md:size-9', flutuante && 'size-12 rounded-full bg-background shadow-lg')} onClick={desktop ? undefined : () => abrir(true)}>
      <MoreHorizontal aria-hidden />
      {alterado && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-foreground md:top-1 md:right-1 ring-2 ring-background" />}
    </Button>
  )
  if (desktop) {
    return (
      <Popover open={aberto} onOpenChange={abrir}>
        <PopoverTrigger asChild>{gatilho}</PopoverTrigger>
        <PopoverContent align="end" collisionPadding={12} className="flex max-h-[min(40rem,var(--radix-popover-content-available-height))] w-80 flex-col overflow-hidden p-0">
          <div className="min-h-0 flex-1 overflow-y-auto p-4">{conteudo}</div>
          <div className="border-t p-4">{botoes}</div>
        </PopoverContent>
      </Popover>
    )
  }
  return (
    <>
      {gatilho}
      <Drawer open={aberto} onOpenChange={abrir}>
        <DrawerContent className="drawer-vv overflow-hidden">
          <DrawerHeader className="text-left"><DrawerTitle>{titulo}</DrawerTitle><DrawerDescription>Como ver, ordenar e filtrar a lista.</DrawerDescription></DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4" data-vaul-no-drag>{conteudo}</div>
          <div className="border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{botoes}</div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
