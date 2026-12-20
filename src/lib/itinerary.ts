import { countTripDays, somarDias } from './datas'
import type { ItineraryItem } from './types'

/** Todos os dias do período, do primeiro ao último (inclusive). Se o fim for antes do início, devolve só o início. */
export function diasDoPeriodo(inicio: string, fim: string): string[] {
  if (!inicio) return []
  const total = Math.min(400, countTripDays(inicio, fim && fim >= inicio ? fim : inicio).dias)
  return Array.from({ length: total }, (_, i) => somarDias(inicio, i))
}

/** Itens com horário em ordem cronológica; sem horário vêm depois, na ordem em que foram criados. */
export function ordenarDia(itens: ItineraryItem[]) {
  const comHorario = itens.filter((i) => i.time).sort((a, b) => a.time!.localeCompare(b.time!) || a.created_at.localeCompare(b.created_at))
  const semHorario = itens.filter((i) => !i.time).sort((a, b) => (a.sort_order ?? Infinity) - (b.sort_order ?? Infinity) || a.created_at.localeCompare(b.created_at))
  return { comHorario, semHorario }
}

/** Itens que ficaram fora do período (por exemplo, depois de mudar as datas da viagem). */
export const foraDoPeriodo = (itens: ItineraryItem[], dias: string[]) => itens.filter((i) => i.day != null && !dias.includes(i.day))
/** Itens sem dia: a seção "Ideias (sem dia)". */
export const ideias = (itens: ItineraryItem[]) => itens.filter((i) => i.day == null)
