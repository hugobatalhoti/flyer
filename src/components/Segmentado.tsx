import type { ReactNode } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export type OpcaoSegmentada<T extends string> = { valor: T; rotulo: string; icone?: ReactNode; soIcone?: boolean }

/**
 * Controle segmentado do design system (Tabs sem conteúdo): para escolher UMA opção entre poucas
 * (tema, abas de uma seção). Nunca use botões soltos lado a lado para isso.
 */
export function Segmentado<T extends string>({ valor, aoMudar, opcoes, rotulo, className }: { valor: T; aoMudar: (v: T) => void; opcoes: OpcaoSegmentada<T>[]; rotulo: string; className?: string }) {
  return (
    <Tabs value={valor} onValueChange={(v) => aoMudar(v as T)} className={className}>
      <TabsList aria-label={rotulo} className="grid w-full select-none gap-1" style={{ gridTemplateColumns: `repeat(${opcoes.length}, minmax(0, 1fr))` }}>
        {opcoes.map((o) => (
          <TabsTrigger key={o.valor} value={o.valor} className={cn('min-h-10 gap-1.5 px-2 md:min-h-8 md:px-3')}>{o.icone}<span className={o.soIcone ? 'sr-only' : 'whitespace-nowrap'}>{o.rotulo}</span></TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/** Um botão com a mesma altura, raio e fundo do controle segmentado (para ações como "Filtros" ao lado de um Segmentado). */
export function BotaoSegmentado({ rotulo, icone, onClick, className }: { rotulo: string; icone?: ReactNode; onClick: () => void; className?: string }) {
  return (
    <Tabs value="" className={className}>
      <TabsList>
        <TabsTrigger value="acao" onClick={onClick} className="min-h-10 gap-1.5 px-3 md:min-h-8">{icone}<span className="whitespace-nowrap">{rotulo}</span></TabsTrigger>
      </TabsList>
    </Tabs>
  )
}
