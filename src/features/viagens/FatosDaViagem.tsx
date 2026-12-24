import { BedDouble, Bus, CalendarDays, Car, MapPinned, Moon, Plane } from 'lucide-react'
import type { ComponentType, ReactNode } from 'react'
import { Flag, nomePais } from '@/components/Flag'
import { Badge } from '@/components/ui/badge'
import { budgets, goals, itinerary } from '@/lib/data/store'
import { noitesPagas } from '@/lib/budgets'
import { countTripDays, periodoCompacto } from '@/lib/datas'
import { labels, type Trip } from '@/lib/types'
import { cn } from '@/lib/utils'

const ICONE: Record<string, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = { 'Avião': Plane, 'Carro próprio': Car, 'Carro alugado': Car, 'Ônibus': Bus }

/** Quanto a viagem custa ao casal: a meta da viagem inteira, os orçamentos escolhidos ou, sem nada disso, o que já foi gasto. */
export function useTotalDoCasal(viagem: Trip, gasto: number) {
  const meta = goals.useRows().find((g) => g.trip_id === viagem.id && g.kind === 'financeira_viagem' && g.status !== 'arquivada')
  return meta?.target_amount || viagem.budget || gasto
}

/** O que já foi escolhido na viagem: noites, transporte, hospedagem, roteiro e valor. Só aparece o que existe. */
export function useFatosDaViagem(viagem: Trip) {
  const escolhidos = budgets.useRows().filter((b) => b.trip_id === viagem.id && b.chosen)
  const passeios = itinerary.useRows().filter((i) => i.trip_id === viagem.id && i.place).length
  const hospedagem = escolhidos.find((b) => b.category === 'hospedagem'), passagem = escolhidos.find((b) => b.category === 'passagem')
  const noites = hospedagem ? noitesPagas(hospedagem, viagem) : countTripDays(viagem.start_date, viagem.end_date).noites
  return [
    noites > 0 && { Icone: Moon, texto: `${noites} ${noites === 1 ? 'noite' : 'noites'}` },
    passagem && { Icone: ICONE[passagem.kind] ?? Bus, texto: passagem.kind },
    hospedagem && { Icone: BedDouble, texto: viagem.lodging_name || hospedagem.kind },
    passeios > 0 && { Icone: MapPinned, texto: `${passeios} ${passeios === 1 ? 'passeio' : 'passeios'}` },
  ].filter((f) => !!f)
}

export function FatosDaViagem({ viagem, className }: { viagem: Trip; className?: string }) {
  const fatos = useFatosDaViagem(viagem)
  if (fatos.length === 0) return null
  return (
    // a linha é a borda esquerda de cada item; a do primeiro de cada fileira fica fora do recorte
    <div className={cn('overflow-hidden', className)}><ul className="-ml-3 flex flex-wrap gap-y-2 text-sm leading-5" data-testid="fatos-viagem">
      {fatos.map(({ Icone, texto }) => <li key={texto} className="relative flex min-w-0 items-center gap-2 px-3 before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-border"><Icone className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="min-w-0 truncate">{texto}</span></li>)}
    </ul></div>
  )
}

/**
 * Cabeçalho da viagem, igual em Viagens e na Visão geral: bandeira, nome • país | datas e o status, em uma linha só.
 * Onde não cabe (celular), datas e status descem juntos e o divisor fica fora da vista, nunca sozinho.
 */
export function CabecalhoDaViagem({ viagem, link }: { viagem: Trip; link?: ReactNode }) {
  return (
    <div className="overflow-hidden" data-testid="cabecalho-viagem"><div className="-ml-6 flex flex-wrap items-center gap-y-1">
      <div className="flex max-w-full min-w-0 items-center pl-6">
        <Flag code={viagem.country_code} className="mr-3 h-5 w-7" />
        <p className="flex min-w-0 items-center gap-2"><span className="min-w-0 truncate font-semibold">{link ?? viagem.name}</span><span aria-hidden className="size-1 shrink-0 rounded-full bg-muted-foreground" /><span className="shrink-0 text-muted-foreground">{nomePais(viagem.country_code)}</span></p>
      </div>
      <div className="flex max-w-full flex-auto flex-wrap items-center justify-between gap-y-1">
        <p className="relative flex items-center gap-2 pr-2 pl-6 leading-5 whitespace-nowrap text-muted-foreground before:absolute before:inset-y-0 before:left-3 before:w-px before:bg-border"><CalendarDays className="size-4 shrink-0" aria-hidden />{periodoCompacto(viagem.start_date, viagem.end_date)}</p>
        <Badge variant="secondary" className="ml-auto">{labels.tripStatus[viagem.status]}</Badge>
      </div>
    </div></div>
  )
}
