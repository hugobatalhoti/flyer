import type { ComponentProps } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** Só aparelhos com mouse de verdade têm "hover". Em telas de toque, o tooltip abriria sozinho no foco do toque. */
const temHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** Botão só de ícone: sempre com aria-label; Tooltip apenas onde existe mouse. */
export function IconButton({ label, children, variant = 'ghost', ...props }: ComponentProps<typeof Button> & { label: string }) {
  const botao = <Button size="icon" variant={variant} aria-label={label} {...props}>{children}</Button>
  if (!temHover()) return botao
  return (
    <Tooltip>
      <TooltipTrigger asChild>{botao}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
