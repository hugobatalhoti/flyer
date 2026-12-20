import { Trash2 } from 'lucide-react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { sincronizarStatusDestinos } from '@/lib/data/statusDestinos'
import { budgets, checklist, expenses, goals, itinerary, removerViagem } from '@/lib/data/store'
import type { Trip } from '@/lib/types'

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

/** Botão destrutivo "Excluir viagem" com confirmação que lista tudo o que será apagado junto. */
export function ExcluirViagem({ trip, aoExcluir }: { trip: Trip; aoExcluir?: () => void }) {
  const itens = [
    [expenses.useRows().filter((g) => g.trip_id === trip.id).length, 'gasto', 'gastos'],
    [budgets.useRows().filter((b) => b.trip_id === trip.id).length, 'orçamento', 'orçamentos'],
    [itinerary.useRows().filter((i) => i.trip_id === trip.id).length, 'item do roteiro', 'itens do roteiro'],
    [checklist.useRows().filter((i) => i.trip_id === trip.id).length, 'item do checklist', 'itens do checklist'],
    [goals.useRows().filter((g) => g.trip_id === trip.id).length, 'meta ligada à viagem', 'metas ligadas à viagem'],
  ] as const
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button type="button" variant="destructive"><Trash2 aria-hidden />Excluir viagem</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir “{trip.name}”?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>
              <p>Isto também apaga, para sempre:</p>
              <ul className="mt-2 list-disc pl-5">
                {itens.map(([n, um, varios]) => <li key={um}>{plural(n, um, varios)}</li>)}
              </ul>
              <p className="mt-3 font-medium text-foreground">Não dá para desfazer.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive-hover" onClick={() => { removerViagem(trip.id); sincronizarStatusDestinos(); aoExcluir?.() }}>Excluir viagem</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
