import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { levarCampoParaVisivel, useTravarRolagem } from '@/lib/viewport'
import { cn } from '@/lib/utils'

/**
 * Folha de baixo do celular, feita para formulários com teclado. Ocupa exatamente a área visível (visualViewport):
 * quando o teclado abre, a área encolhe e a folha continua inteira acima dele, com o cabeçalho sempre visível e o conteúdo rolando por dentro.
 * Não usa gesto de arrastar (que briga com o teclado) e não mexe na página de fundo. Renderiza no <body>.
 */
export function FolhaInferior({ aberto, aoFechar, titulo, esquerda, direita, children, className }: { aberto: boolean; aoFechar: () => void; titulo: string; esquerda?: ReactNode; direita?: ReactNode; children: ReactNode; className?: string }) {
  useTravarRolagem(aberto)
  useEffect(() => {
    if (!aberto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar() }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [aberto, aoFechar])
  if (!aberto) return null
  return createPortal(
    <div className="fixed top-[var(--vvt,0px)] left-0 z-[70] flex h-[var(--vvh,100dvh)] w-full items-end overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-black/50 animate-in fade-in-0 duration-200" onClick={aoFechar} />
      <div role="dialog" aria-modal="true" aria-label={titulo} className={cn('relative flex max-h-[calc(100%-0.5rem)] w-full flex-col rounded-t-2xl bg-background shadow-2xl animate-in slide-in-from-bottom duration-300 ease-out', className)}>
        <div className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b px-2 py-1">
          <div className="justify-self-start">{esquerda}</div>
          <h2 className="px-2 text-base font-semibold">{titulo}</h2>
          <div className="justify-self-end">{direita}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onFocusCapture={levarCampoParaVisivel}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}
