import { BedDouble, Bus, Car, MapPinned, Moon, Plane } from 'lucide-react'
import type { ComponentType } from 'react'
import { budgets, goals, itinerary } from '@/lib/data/store'
import { noitesPagas } from '@/lib/budgets'
import { countTripDays } from '@/lib/datas'
import { formatarMoeda } from '@/lib/finance'
import type { Trip } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONE: Record<string, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = { 'Avião': Plane, 'Carro próprio': Car, 'Carro alugado': Car, 'Ônibus': Bus }

/** Quanto a viagem custa ao casal: a meta da viagem inteira, os orçamentos escolhidos ou, sem nada disso, o que já foi gasto. */
export function TotalDoCasal({ viagem, gasto }: { viagem: Trip; gasto: number }) {
  const meta = goals.useRows().find((g) => g.trip_id === viagem.id && g.kind === 'financeira_viagem' && g.status !== 'arquivada')
  const total = meta?.target_amount || viagem.budget || gasto
  return <>{total > 0 ? formatarMoeda(total) : 'A definir'}</>
}

/** O que já foi escolhido na viagem: noites, transporte, hospedagem, roteiro e valor. Só aparece o que existe. */
export function FatosDaViagem({ viagem, className }: { viagem: Trip; className?: string }) {
  const escolhidos = budgets.useRows().filter((b) => b.trip_id === viagem.id && b.chosen)
  const passeios = itinerary.useRows().filter((i) => i.trip_id === viagem.id && i.place).length
  const hospedagem = escolhidos.find((b) => b.category === 'hospedagem'), passagem = escolhidos.find((b) => b.category === 'passagem')
  const noites = hospedagem ? noitesPagas(hospedagem, viagem) : countTripDays(viagem.start_date, viagem.end_date).noites
  const fatos = [
    noites > 0 && { Icone: Moon, texto: `${noites} ${noites === 1 ? 'noite' : 'noites'}` },
    passagem && { Icone: ICONE[passagem.kind] ?? Bus, texto: passagem.kind },
    hospedagem && { Icone: BedDouble, texto: viagem.lodging_name || hospedagem.kind },
    passeios > 0 && { Icone: MapPinned, texto: `${passeios} ${passeios === 1 ? 'passeio' : 'passeios'}` },
  ].filter((f) => !!f)
  if (fatos.length === 0) return null
  return (
    // a linha é a borda esquerda de cada item; a do primeiro de cada fileira fica fora do recorte
    <div className={cn('overflow-hidden', className)}><ul className="-ml-3 flex flex-wrap gap-y-2 text-sm leading-5" data-testid="fatos-viagem">
      {fatos.map(({ Icone, texto }) => <li key={texto} className="flex min-w-0 items-center gap-1.5 border-l px-3"><Icone className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="min-w-0 truncate">{texto}</span></li>)}
    </ul></div>
  )
}
