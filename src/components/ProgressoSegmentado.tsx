import { useEffect, useState } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { corPessoa } from '@/lib/pessoas'
import type { Person } from '@/lib/types'
import { cn } from '@/lib/utils'

export type Segmento = { person: Person; valor: number }

export type Dica = (s: Segmento) => string

/** Barra de progresso com um trecho de cada pessoa. Cada trecho tem um Tooltip (mouse, toque e teclado) com o nome e o valor: a cor nunca é a única pista. */
export function ProgressoSegmentado({ segmentos, alvo, rotulo, className, dica }: { segmentos: Segmento[]; alvo: number; rotulo: string; className?: string; dica?: Dica }) {
  const [ligado, setLigado] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setLigado(true)); return () => cancelAnimationFrame(id) }, [])
  const total = segmentos.reduce((s, x) => s + x.valor, 0)
  const pct = alvo > 0 ? Math.min(100, (total / alvo) * 100) : 0
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}
      className={cn('flex h-2.5 w-full overflow-hidden rounded-full border border-input bg-secondary', className)}>
      {segmentos.filter((s) => s.valor > 0).map((s) => {
        const barra = <div role={dica ? 'img' : undefined} aria-label={dica?.(s)} tabIndex={dica ? 0 : undefined} className={cn('h-full border-r border-background outline-none transition-[width] duration-500 ease-out last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring', corPessoa[s.person].fundo)}
          style={{ width: ligado && alvo > 0 ? `${Math.min(100, (s.valor / alvo) * 100) * (total > alvo ? alvo / total : 1)}%` : '0%' }} />
        return dica ? <Tooltip key={s.person}><TooltipTrigger asChild>{barra}</TooltipTrigger><TooltipContent>{dica(s)}</TooltipContent></Tooltip> : <div key={s.person} className="contents">{barra}</div>
      })}
    </div>
  )
}

/** Legenda com nome e valor de cada pessoa (marcador colorido + nome). */
export function LegendaPessoas({ itens }: { itens: { person: Person; nome: string; texto: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {itens.map((i) => <li key={i.person} className="inline-flex items-center gap-1.5"><span aria-hidden className={cn('size-2.5 rounded-full', corPessoa[i.person].fundo)} /><span className="font-medium text-foreground">{i.nome}</span> {i.texto}</li>)}
    </ul>
  )
}
