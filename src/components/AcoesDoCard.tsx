import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Botões de um card: sempre embaixo, à direita, com UM em destaque na cor da marca (o último, na ponta). Os outros, só com contorno.
 * No celular eles dividem a largura toda.
 */
export const AcoesDoCard = ({ children, className }: { children: ReactNode; className?: string }) => <div data-acoes className={cn('mt-auto flex flex-wrap justify-end gap-2 max-md:*:flex-1', className)}>{children}</div>
