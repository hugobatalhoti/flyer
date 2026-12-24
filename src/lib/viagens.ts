import type { Trip } from './types'

export type OrdemDasViagens = 'data' | 'nome'
export type Mostrar = 'todas' | 'proximas' | 'concluidas'
export type GrupoDeViagens = { chave: Exclude<Mostrar, 'todas'>; titulo: string; viagens: Trip[] }

/**
 * Viagens sempre separadas: primeiro as próximas (planejando, reservada ou em andamento), depois as concluídas.
 * Por data, as próximas vêm da mais perto; as concluídas, da mais recente. Grupo vazio não aparece.
 */
export function agruparViagens(lista: Trip[], { ordem, mostrar }: { ordem: OrdemDasViagens; mostrar: Mostrar }): GrupoDeViagens[] {
  const arrumar = (concluida: boolean) => lista.filter((t) => (t.status === 'concluida') === concluida)
    .sort((a, b) => ordem === 'nome' ? a.name.localeCompare(b.name, 'pt-BR') : (concluida ? -1 : 1) * a.start_date.localeCompare(b.start_date))
  const grupos: GrupoDeViagens[] = [{ chave: 'proximas', titulo: 'Próximas viagens', viagens: arrumar(false) }, { chave: 'concluidas', titulo: 'Viagens concluídas', viagens: arrumar(true) }]
  return grupos.filter((g) => g.viagens.length > 0 && (mostrar === 'todas' || mostrar === g.chave))
}
