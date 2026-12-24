import type { Trip } from './types'

export type OrdemDasViagens = 'data' | 'nome'
export type Mostrar = 'todas' | 'proximas' | 'passadas'

/** Por data: primeiro as próximas (a mais perto antes) e depois as passadas (a mais recente antes). */
export function listarViagens(lista: Trip[], { ordem, mostrar }: { ordem: OrdemDasViagens; mostrar: Mostrar }): Trip[] {
  const passada = (t: Trip) => t.status === 'concluida'
  const filtradas = lista.filter((t) => mostrar === 'todas' || passada(t) === (mostrar === 'passadas'))
  if (ordem === 'nome') return filtradas.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return filtradas.sort((a, b) => Number(passada(a)) - Number(passada(b)) || (passada(a) ? b.start_date.localeCompare(a.start_date) : a.start_date.localeCompare(b.start_date)))
}
