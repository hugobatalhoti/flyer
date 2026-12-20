import { Target } from 'lucide-react'
import { destinations, trips } from '@/lib/data/store'
import { destinoDaMeta, destinoDaViagem } from '@/lib/capa'
import type { Goal, Trip } from '@/lib/types'
import { cn } from '@/lib/utils'
import { DestinoCapa } from './DestinoCapa'

type Extra = Omit<React.ComponentProps<typeof DestinoCapa>, 'destino'>

/** Foto de uma viagem: sempre a capa do destino ligado a ela (nunca uma imagem própria). */
export function CapaDaViagem({ viagem, ...resto }: { viagem: Pick<Trip, 'destination_id'> } & Extra) {
  const dests = destinations.useRows()
  return <DestinoCapa destino={destinoDaViagem(viagem, dests)} {...resto} />
}

/** Foto de uma meta ligada a uma viagem (ou destino). Meta geral não tem foto: ícone neutro cinza. */
export function CapaDaMeta({ meta, className, ...resto }: { meta: Pick<Goal, 'trip_id' | 'destination_id'> } & Extra) {
  const dests = destinations.useRows()
  const viagens = trips.useRows()
  const destino = destinoDaMeta(meta, viagens, dests)
  if (!destino) return <div aria-hidden className={cn('grid place-items-center bg-muted text-muted-foreground/70', className)}><Target className="size-[45%] max-h-6 max-w-6" /></div>
  return <DestinoCapa destino={destino} className={className} {...resto} />
}
