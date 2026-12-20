import { useAuth } from '@/lib/auth'
import { profiles } from '@/lib/data/store'

/** Perfil de quem está logado (no modo local, sempre o Hugo). */
export function useMeuPerfil() {
  const { pessoa } = useAuth()
  return profiles.useRows().find((p) => p.person === pessoa)
}
