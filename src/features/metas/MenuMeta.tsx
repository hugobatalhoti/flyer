import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { IconButton } from '@/components/IconButton'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { contributions, removerMeta } from '@/lib/data/store'
import type { Goal } from '@/lib/types'

/** Menu ⋯ da meta: Editar e Excluir (a exclusão confirma e avisa quantos aportes saem junto). */
export function MenuMeta({ meta, className, aoEditar }: { meta: Goal; className?: string; aoEditar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const aportes = contributions.useRows().filter((c) => c.goal_id === meta.id).length
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={`Opções da meta ${meta.title}`} variant="ghost" className={className}><MoreHorizontal className="size-5" aria-hidden /></IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoEditar}><Pencil className="size-4" aria-hidden />Editar</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 text-destructive focus:text-destructive md:min-h-0" onSelect={() => setConfirmando(true)}><Trash2 className="size-4" aria-hidden />Excluir</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir “{meta.title}”?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <p>{aportes === 0 ? 'Esta meta não tem valores guardados.' : `Isto também apaga ${aportes === 1 ? '1 valor guardado' : `${aportes} valores guardados`} nela.`}</p>
                <p className="mt-2 font-medium text-foreground">Não dá para desfazer.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive-hover" onClick={() => { removerMeta(meta.id); toast.success(`Meta “${meta.title}” excluída.`) }}>Excluir meta</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
