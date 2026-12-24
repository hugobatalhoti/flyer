import { Check, LayoutGrid, List, MoreHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { nomePais } from '@/components/Flag'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useDesktop } from '@/hooks/use-media-query'
import { meses, type FiltrosDestinos, type Ordem } from '@/lib/destinos'
import { useTravarRolagem } from '@/lib/viewport'
import type { DestinationStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

export type Visao = 'quadro' | 'lista'
type Mostrar = 'ativos' | 'visitados' | 'todos'
type Rascunho = { visao: Visao; ordem: Ordem; mostrar: Mostrar; pais: string; mes: string }

const todosStatus: DestinationStatus[] = ['sonho', 'planejando', 'reservado', 'visitado']
const padrao: Rascunho = { visao: 'quadro', ordem: 'nome', mostrar: 'ativos', pais: 'todos', mes: 'todos' }
const mostrarDe = (s: DestinationStatus[]): Mostrar => (s.length === 0 ? 'ativos' : s.length === 1 && s[0] === 'visitado' ? 'visitados' : 'todos')
const statusDe = (m: Mostrar): DestinationStatus[] => (m === 'todos' ? todosStatus : m === 'visitados' ? ['visitado'] : [])

/** Algo diferente do padrão (Quadro, por nome, só ativos, sem filtros)? Acende o ponto no botão. */
export const opcoesAlteradas = (visao: Visao, f: FiltrosDestinos) => visao !== 'quadro' || f.ordem !== 'nome' || mostrarDe(f.status) !== 'ativos' || f.pais !== 'todos' || f.mes !== 'todos'

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="grid gap-1">
      <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{titulo}</h3>
      <div role="radiogroup" aria-label={titulo} className="divide-y overflow-hidden rounded-xl ring-1 ring-border">{children}</div>
    </section>
  )
}
function Opcao({ rotulo, marcado, aoEscolher, icone }: { rotulo: string; marcado: boolean; aoEscolher: () => void; icone?: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={marcado} onClick={aoEscolher} className={cn('flex min-h-12 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm outline-none transition-colors hover:bg-accent/60 focus-visible:bg-accent active:bg-accent', marcado && 'font-medium')}>
      {icone && <span className="text-muted-foreground [&_svg]:size-4" aria-hidden>{icone}</span>}
      <span className="flex-1">{rotulo}</span>
      <Check className={cn('size-4', marcado ? 'opacity-100' : 'opacity-0')} aria-hidden />
    </button>
  )
}

function Conteudo({ r, mudar, paises }: { r: Rascunho; mudar: (p: Partial<Rascunho>) => void; paises: string[] }) {
  return (
    <div className="grid gap-4">
      <Grupo titulo="Visualização">
        <Opcao rotulo="Quadro" icone={<LayoutGrid />} marcado={r.visao === 'quadro'} aoEscolher={() => mudar({ visao: 'quadro' })} />
        <Opcao rotulo="Lista" icone={<List />} marcado={r.visao === 'lista'} aoEscolher={() => mudar({ visao: 'lista' })} />
      </Grupo>
      <Grupo titulo="Ordenar por">
        {([['nome', 'Nome'], ['orcamento', 'Orçamento'], ['epoca', 'Época']] as const).map(([v, t]) => <Opcao key={v} rotulo={t} marcado={r.ordem === v} aoEscolher={() => mudar({ ordem: v })} />)}
      </Grupo>
      <Grupo titulo="Mostrar">
        {([['ativos', 'Ativos'], ['visitados', 'Visitados'], ['todos', 'Todos']] as const).map(([v, t]) => <Opcao key={v} rotulo={t} marcado={r.mostrar === v} aoEscolher={() => mudar({ mostrar: v })} />)}
      </Grupo>
      <section aria-label="Filtrar por" className="grid gap-2">
        <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Filtrar por</h3>
        <Select value={r.pais} onValueChange={(v) => mudar({ pais: v })}>
          <SelectTrigger aria-label="País" className="h-11 w-full"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos os países</SelectItem>{paises.map((c) => <SelectItem key={c} value={c}>{nomePais(c)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={r.mes} onValueChange={(v) => mudar({ mes: v })}>
          <SelectTrigger aria-label="Época ideal" className="h-11 w-full"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Qualquer época</SelectItem>{meses.map((m, i) => <SelectItem key={m} value={String(i)} className="capitalize">{m}</SelectItem>)}</SelectContent>
        </Select>
      </section>
    </div>
  )
}

/**
 * Um único botão (três pontos) com tudo de visualização, ordem e filtros.
 * Celular: folha de baixo com [Aplicar] e [Limpar]. Desktop: popover ancorado no botão (mesmos botões).
 */
export function OpcoesDestinos({ visao, aoVisao, f, aoFiltros, paises, flutuante }: { flutuante?: boolean; visao: Visao; aoVisao: (v: Visao) => void; f: FiltrosDestinos; aoFiltros: (p: Partial<FiltrosDestinos>) => void; paises: string[] }) {
  const desktop = useDesktop()
  const [aberto, setAberto] = useState(false)
  const atual: Rascunho = { visao, ordem: f.ordem, mostrar: mostrarDe(f.status), pais: f.pais, mes: f.mes }
  const [r, setR] = useState<Rascunho>(atual)
  useTravarRolagem(aberto && !desktop)
  const alterado = opcoesAlteradas(visao, f)
  const abrir = (a: boolean) => { if (a) setR(atual); setAberto(a) }
  const aplicar = (x: Rascunho) => { aoVisao(x.visao); aoFiltros({ ordem: x.ordem, status: statusDe(x.mostrar), pais: x.pais, mes: x.mes }); setAberto(false) }
  const botoes = (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" className="h-11" onClick={() => aplicar(padrao)}>Limpar</Button>
      <Button className="h-11" onClick={() => aplicar(r)}>Aplicar</Button>
    </div>
  )
  const gatilho = (
    <Button type="button" variant="outline" size="icon" aria-label={alterado ? 'Visualização, ordem e filtros (alterados)' : 'Visualização, ordem e filtros'} className={cn('relative size-11 shrink-0 md:size-9', flutuante && 'size-12 rounded-full bg-background shadow-lg')} onClick={desktop ? undefined : () => abrir(true)}>
      <MoreHorizontal aria-hidden />
      {alterado && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-foreground ring-2 ring-background" />}
    </Button>
  )
  if (desktop) {
    return (
      <Popover open={aberto} onOpenChange={abrir}>
        <PopoverTrigger asChild>{gatilho}</PopoverTrigger>
        <PopoverContent align="end" collisionPadding={12} className="flex max-h-[min(40rem,var(--radix-popover-content-available-height))] w-80 flex-col overflow-hidden p-0">
          <div className="min-h-0 flex-1 overflow-y-auto p-4"><Conteudo r={r} mudar={(p) => setR((x) => ({ ...x, ...p }))} paises={paises} /></div>
          <div className="border-t p-3">{botoes}</div>
        </PopoverContent>
      </Popover>
    )
  }
  return (
    <>
      {gatilho}
      <Drawer open={aberto} onOpenChange={abrir}>
        <DrawerContent className="drawer-vv overflow-hidden">
          <DrawerHeader className="text-left"><DrawerTitle>Destinos</DrawerTitle><DrawerDescription>Como ver, ordenar e filtrar a lista.</DrawerDescription></DrawerHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4" data-vaul-no-drag>
            <Conteudo r={r} mudar={(p) => setR((x) => ({ ...x, ...p }))} paises={paises} />
          </div>
          <div className="border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{botoes}</div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
