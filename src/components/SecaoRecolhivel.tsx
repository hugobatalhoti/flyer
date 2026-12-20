import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

const chave = (pessoa: string | null, id: string) => `flyer-secao:${pessoa ?? 'local'}:${id}`
function lido(k: string): boolean | null {
  try { const v = localStorage.getItem(k); return v === '1' ? true : v === '0' ? false : null } catch { return null }
}

/**
 * Seção que abre e fecha (Collapsible oficial): cabeçalho clicável com seta e contador, por exemplo "Incluso (3)".
 * Com `lembrar`, o estado aberto/fechado fica salvo por pessoa neste aparelho (localStorage).
 * A animação vem do CollapsibleContent e é desligada com prefers-reduced-motion (index.css).
 */
export function SecaoRecolhivel({ id, titulo, contador, padraoAberta = false, lembrar = false, children, className }: {
  id: string; titulo: string; contador?: number; padraoAberta?: boolean; lembrar?: boolean; children: ReactNode; className?: string
}) {
  const { pessoa } = useAuth()
  const k = chave(pessoa, id)
  const [aberta, setAberta] = useState(() => (lembrar ? lido(k) : null) ?? padraoAberta)
  const mudar = (v: boolean) => {
    setAberta(v)
    if (lembrar) try { localStorage.setItem(k, v ? '1' : '0') } catch { /* sem armazenamento: só não lembra */ }
  }
  return (
    <Collapsible open={aberta} onOpenChange={mudar} className={cn('min-w-0', className)}>
      <CollapsibleTrigger className="group flex min-h-9 w-full items-center justify-between gap-2 rounded-md py-1 text-left text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <span className="min-w-0 truncate">{titulo}{contador != null && <span className="font-normal text-muted-foreground"> ({contador})</span>}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent><div className="pt-2 pb-1">{children}</div></CollapsibleContent>
    </Collapsible>
  )
}
