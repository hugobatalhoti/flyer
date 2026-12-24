import type { ReactNode } from 'react'
import { AnimatedText } from '@/components/AnimatedText'
import { cn } from '@/lib/utils'

/** Cabeçalho padrão de toda tela: título grande e descrição (sem rótulo acima do título). O título aparece letra a letra na primeira exibição. */
export function PageHeader({ titulo, descricao, acao, compacto, resumo, semFolga }: { titulo: string; descricao?: string; acao?: ReactNode; compacto?: boolean; resumo?: string; /** Celular: sem margem embaixo e subindo 8px, para o primeiro card ficar a 16px do topo (igual às laterais). */ semFolga?: boolean }) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4 max-md:justify-end', resumo && 'max-md:items-center max-md:justify-between', compacto && 'max-md:mb-0 max-md:shrink-0 max-md:flex-nowrap max-md:items-center', (!acao || semFolga) && 'max-md:mb-0', semFolga && 'max-md:-mt-2')}>
      {/* No celular o título já está no header: aqui fica só para leitores de tela */}
      <div className="max-md:sr-only">
        <h1 className="text-3xl font-semibold tracking-tight"><AnimatedText texto={titulo} /></h1>
        {descricao && <p className="mt-1 max-w-prose text-muted-foreground">{descricao}</p>}
      </div>
      {resumo && <p className="text-sm text-muted-foreground md:hidden">{resumo}</p>}
      {acao}
    </div>
  )
}
