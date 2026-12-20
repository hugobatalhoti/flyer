import { useState, type CSSProperties, type ElementType } from 'react'
import { cn } from '@/lib/utils'

const PASSO_MS = 25
const reduzir = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Revela o texto letra a letra (cerca de 25 ms entre elas, com leve subida e fade).
 * Só anima na primeira exibição do componente; se o texto mudar depois, troca sem reanimar.
 * Use em títulos de página e de cards principais, nunca em parágrafos. O texto inteiro fica em texto oculto (sr-only) para leitores de tela.
 */
export function AnimatedText({ texto, as: Tag = 'span', className }: { texto: string; as?: ElementType; className?: string }) {
  // Decidido uma vez, na primeira exibição: re-renders não reiniciam a animação.
  const [animar] = useState(() => !reduzir() && texto.length <= 60)
  const Raiz = Tag as ElementType
  if (!animar) return <Raiz className={className}>{texto}</Raiz>
  let i = 0
  return (
    <Raiz className={className}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden>
        {texto.split(/(\s+)/).map((parte, p) => (/^\s+$/.test(parte) ? parte : (
          <span key={p} className="inline-block whitespace-nowrap">
            {Array.from(parte).map((ch, k) => <span key={k} className="letra-entra" style={{ '--atraso': `${i++ * PASSO_MS}ms` } as CSSProperties}>{ch}</span>)}
          </span>
        )))}
      </span>
    </Raiz>
  )
}

/** Rótulo que muda de valor (status, nome da viagem, abas): troca com fade e leve deslocamento. */
export function TextoTroca({ texto, className }: { texto: string; className?: string }) {
  return <span key={texto} className={cn('troca-entra', className)}>{texto}</span>
}
