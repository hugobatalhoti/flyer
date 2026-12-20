import type { Trip } from './types'

/** Viagem ativa: a que está acontecendo hoje; senão, a próxima que ainda vai acontecer. */
export function viagemAtiva(trips: Trip[], hoje: string): Trip | undefined {
  const abertas = trips.filter((t) => t.status !== 'concluida' || (t.start_date <= hoje && hoje <= t.end_date))
  return abertas.find((t) => t.start_date <= hoje && hoje <= t.end_date) ?? proximaViagem(trips, hoje)
}

export const proximaViagem = (trips: Trip[], hoje: string): Trip | undefined =>
  trips.filter((t) => t.status !== 'concluida' && t.end_date >= hoje).sort((a, b) => a.start_date.localeCompare(b.start_date))[0]
