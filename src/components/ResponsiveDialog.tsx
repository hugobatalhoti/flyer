import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { useDesktop } from '@/hooks/use-media-query'
import { levarCampoParaVisivel, useTravarRolagem } from '@/lib/viewport'
import { cn } from '@/lib/utils'

/**
 * Cadastros e edições: Dialog central no desktop, Drawer no celular.
 * O cabeçalho fica fixo e só o conteúdo rola; use <RodapeForm> no fim do formulário para fixar os botões.
 */
export function ResponsiveDialog({ aberto, aoMudar, titulo, descricao, children, largo, compacto }: { aberto: boolean; aoMudar: (a: boolean) => void; titulo: string; descricao?: string; children: ReactNode; largo?: boolean; compacto?: boolean }) {
  const desktop = useDesktop()
  useTravarRolagem(aberto && !desktop)
  if (desktop) {
    return (
      <Dialog open={aberto} onOpenChange={aoMudar}>
        <DialogContent className={cn('flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0', largo ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
          <DialogHeader className={cn('px-6 pt-6 pr-12', compacto ? 'pb-3' : 'pb-4')}>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogDescription>{descricao ?? 'Preencha os campos e salve.'}</DialogDescription>
          </DialogHeader>
          <div className={cn('min-h-0 min-w-0 flex-1 overflow-y-auto px-6 [--rd-px:1.5rem]', compacto && '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden')}>{children}</div>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <Drawer open={aberto} onOpenChange={aoMudar} repositionInputs={false}>
      <DrawerContent className="drawer-vv overflow-hidden">
        <DrawerHeader className="text-left">
          <DrawerTitle>{titulo}</DrawerTitle>
          <DrawerDescription>{descricao ?? 'Preencha os campos e salve.'}</DrawerDescription>
        </DrawerHeader>
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 [--rd-px:1rem]" data-vaul-no-drag onFocusCapture={levarCampoParaVisivel}>{children}</div>
      </DrawerContent>
    </Drawer>
  )
}

/** Botões do formulário, fixos na base do diálogo (a rolagem fica só no conteúdo). */
export function RodapeForm({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('sticky bottom-0 z-10 -mx-[var(--rd-px,0px)] mt-4 flex flex-wrap items-center justify-end gap-2 border-t bg-background px-[var(--rd-px,0px)] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]', className)}>
      {children}
    </div>
  )
}
