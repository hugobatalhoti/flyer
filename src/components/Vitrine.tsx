import type { ReactNode, Ref } from 'react'
import { Flag, nomePais } from '@/components/Flag'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/**
 * Estrutura única das telas de cards com foto (Destinos e Viagens). O que muda entre elas é só o conteúdo.
 * Celular: um card por vez, na altura toda da tela, passando para o lado. Computador: grade de até três colunas.
 */
export function TelaDeCards({ raiz, topo, acoes, children }: { raiz?: Ref<HTMLDivElement>; topo: ReactNode; /** Botões flutuantes do celular */ acoes: ReactNode; children: ReactNode }) {
  return (
    // no celular a tela vai de borda a borda: o card vizinho aparece até o fim, sem ser cortado na margem
    <div ref={raiz} className="flex flex-col max-md:-mx-4 max-md:-mt-3 max-md:h-[calc(100dvh-var(--topo)-2.25rem-var(--reserva-inf))] max-md:overflow-hidden max-md:px-4">
      {topo}
      {children}
      <div className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem+0.75rem)] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 md:hidden">{acoes}</div>
    </div>
  )
}

/**
 * Três colunas só quando o cabeçalho da viagem cabe em uma linha dentro de cada uma.
 * No celular, a foto e as informações dividem as mesmas duas faixas em todos os cards: a foto tem sempre a mesma altura.
 */
const gradeDeCards = 'grid gap-4 lg:grid-cols-2 min-[128rem]:grid-cols-3'
const carrosselDeCards = 'grid snap-x snap-mandatory auto-cols-[86%] grid-flow-col grid-rows-[minmax(0,1fr)_auto] scroll-px-4 gap-x-3 overflow-x-auto overflow-y-hidden px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden has-[>:only-child]:auto-cols-[100%]'
export function Quadro({ carrossel, children }: { carrossel: boolean; children: ReactNode }) {
  return (
    <div className="min-h-0 flex-1 max-md:pb-[4.5rem]">
      <ul data-rolagem className={carrossel ? `-mx-4 h-full ${carrosselDeCards}` : gradeDeCards}>{children}</ul>
    </div>
  )
}

/** Grupo de cards com título (ex.: próximas viagens, viagens concluídas). No celular, cada grupo passa para o lado e a tela rola para baixo; os cards têm a mesma altura dos de Destinos (a área que rola precisa ser um container de tamanho). */
export function GrupoDeCards({ id, titulo, carrossel, children }: { id: string; titulo: string; carrossel: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid min-w-0 gap-3 md:gap-4">
      <h2 id={id} className="text-xl font-semibold max-md:px-4">{titulo}</h2>
      <ul className={carrossel ? `h-[100cqh] ${carrosselDeCards}` : gradeDeCards}>{children}</ul>
    </section>
  )
}

/** Bandeira, nome • país, sempre em uma linha só. Igual em Destinos, Viagens e Visão geral. */
export const NomeEPais = ({ pais, children }: { pais: string; children: ReactNode }) => (
  <div className="flex max-w-full min-w-0 items-center">
    <Flag code={pais} className="mr-3 h-5 w-7" />
    <p className="flex min-w-0 items-center gap-2"><span className="min-w-0 truncate font-semibold">{children}</span><span aria-hidden className="size-1 shrink-0 rounded-full bg-muted-foreground" /><span className="shrink-0 text-muted-foreground">{nomePais(pais)}</span></p>
  </div>
)

/** Foto em cima, menu ⋯ sobre a foto, bandeira com nome e país, selo de status e, abaixo, as informações da tela. O `link` cobre o card inteiro. */
export function CardComFoto({ carrossel, foto, menu, pais = '', link, selo, cabecalho, children }: { carrossel: boolean; foto: (className: string) => ReactNode; menu: ReactNode; pais?: string; link?: ReactNode; selo?: string; /** No lugar de bandeira, nome, país e selo */ cabecalho?: ReactNode; children: ReactNode }) {
  return (
    <li className={carrossel ? 'row-span-2 grid grid-rows-subgrid snap-start' : undefined}>
      <Card className={cn('group/capa relative h-full gap-0 overflow-hidden py-0 transition-colors hover:bg-accent/40', carrossel && 'row-span-2 grid grid-rows-subgrid')}>
        {foto(carrossel ? 'h-full min-h-0' : 'aspect-video')}
        {menu}
        <CardContent className={cn('flex flex-1 flex-col', carrossel ? 'gap-4 p-4' : 'gap-5 p-5')}>
          {cabecalho ?? <div className="flex items-center justify-between gap-3">
            <NomeEPais pais={pais}>{link}</NomeEPais>
            {selo && <Badge variant="secondary">{selo}</Badge>}
          </div>}
          {children}
        </CardContent>
      </Card>
    </li>
  )
}
/** Classe do link que cobre o card (ou a linha da lista) inteiro; o menu ⋯ fica por cima. */
export const linkQueCobre = 'outline-none after:absolute after:inset-0 after:z-[1] after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring'
/** Linha de informações com ícone, no mesmo estilo nas duas telas. */
export const linhaDeInfo = 'flex flex-wrap gap-x-3 gap-y-1 md:gap-x-4 text-sm text-muted-foreground'
