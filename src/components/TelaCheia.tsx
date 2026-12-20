import { ArrowLeft } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from '@/components/IconButton'
import { useTravarRolagem } from '@/lib/viewport'
import { cn } from '@/lib/utils'

/**
 * Tela cheia para o celular (busca, notificações...). Fica ancorada na área realmente visível:
 * altura e topo vêm do visualViewport, então nada fica atrás do teclado.
 * É renderizada no <body> porque o header usa blur (backdrop-filter), que prende elementos fixos dentro dele.
 */
export function TelaCheia({ aberto, aoFechar, titulo, acoes, children, cabecalho, className }: { aberto: boolean; aoFechar: () => void; titulo?: string; acoes?: ReactNode; cabecalho?: ReactNode; children: ReactNode; className?: string }) {
  useTravarRolagem(aberto)
  useEffect(() => {
    if (!aberto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar() }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [aberto, aoFechar])
  if (!aberto) return null
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={titulo} className={cn('fixed top-[var(--vvt,0px)] left-0 z-[70] flex h-[var(--vvh,100dvh)] w-full flex-col bg-background animate-in fade-in-0 slide-in-from-bottom-4 duration-200', className)}>
      <div className="flex min-h-16 shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top)]">
        <IconButton label="Voltar" className="size-11" onClick={aoFechar}><ArrowLeft className="size-6" aria-hidden /></IconButton>
        {cabecalho !== undefined ? cabecalho : <h2 className="min-w-0 flex-1 truncate px-1 text-lg font-semibold">{titulo}</h2>}
        {acoes}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]" data-vaul-no-drag>{children}</div>
    </div>,
    document.body,
  )
}
