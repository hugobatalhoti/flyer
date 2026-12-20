import { ChevronDown } from 'lucide-react'
import { useState, type ComponentType, type ReactNode } from 'react'
import { Card } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Separator } from '@/components/ui/separator'
import { useDesktop } from '@/hooks/use-media-query'
import { useAuth } from '@/lib/auth'

const chave = (pessoa: string | null, id: string) => `flyer-secao:${pessoa ?? 'local'}:${id}`
const lido = (k: string): boolean | null => { try { const v = localStorage.getItem(k); return v === '1' ? true : v === '0' ? false : null } catch { return null } }

/**
 * Card que abre e fecha (accordion): título com ícone, resumo curto quando recolhido (ou sempre, ao lado da seta) e seta de estado.
 * Padrão: recolhido no celular e aberto no desktop; a última escolha de cada pessoa é lembrada por seção, neste aparelho.
 */
export function CardRecolhivel({ id, titulo, icone: Icone, resumo, children, className, style }: { id: string; titulo: string; icone: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>; resumo?: string; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const { pessoa } = useAuth()
  const desktop = useDesktop()
  const [aberto, setAberto] = useState(() => lido(chave(pessoa, id)) ?? desktop)
  const mudar = (v: boolean) => { setAberto(v); try { localStorage.setItem(chave(pessoa, id), v ? '1' : '0') } catch { /* sem armazenamento */ } }
  return (
    <Card className={`gap-0 py-0 ${className ?? ''}`} style={style}>
      <Collapsible open={aberto} onOpenChange={mudar}>
        <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-6">
          <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground"><Icone className="size-4 shrink-0" aria-hidden />{titulo}</span>
          <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">{resumo && <span className="tabular-nums">{resumo}</span>}<ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden /></span>
        </CollapsibleTrigger>
        <CollapsibleContent><Separator />{children}</CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
