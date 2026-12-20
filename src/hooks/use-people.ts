import { profiles } from '@/lib/data/store'
import type { Person } from '@/lib/types'

/** Nomes dos dois usuários (editáveis em Configurações). */
export function usePeople(): Record<Person, string> {
  const p = profiles.useRows()
  return { hugo: p.find((x) => x.person === 'hugo')?.name ?? 'Hugo', cecilia: p.find((x) => x.person === 'cecilia')?.name ?? 'Cecília' }
}
