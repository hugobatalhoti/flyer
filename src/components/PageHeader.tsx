import type { ReactNode } from 'react'
import { AnimatedText } from '@/components/AnimatedText'

/** Cabeçalho padrão de toda tela: título grande e descrição (sem rótulo acima do título). O título aparece letra a letra na primeira exibição. */
export function PageHeader({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: ReactNode}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight"><AnimatedText texto={titulo} /></h1>
        {descricao && <p className="mt-1 max-w-prose text-muted-foreground">{descricao}</p>}
      </div>
      {acao}
    </div>
  )
}
