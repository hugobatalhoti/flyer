import { CloudOff, Loader2, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { supabaseConfigurado } from '@/lib/data/supabase'
import { useStatus } from '@/lib/data/store'

/** Mostra pendências da fila offline. Em modo local (sem Supabase) não aparece. */
export function SyncIndicator() {
  const { pendentes, online, sincronizando } = useStatus()
  if (!supabaseConfigurado || (online && pendentes === 0 && !sincronizando)) return null
  const Icone = !online ? CloudOff : sincronizando ? Loader2 : RefreshCw
  const texto = !online ? (pendentes ? `Offline · ${pendentes} pendente${pendentes > 1 ? 's' : ''}` : 'Offline') : sincronizando ? 'Sincronizando…' : `${pendentes} pendente${pendentes > 1 ? 's' : ''}`
  return (
    <Badge variant="outline" role="status" className="gap-1.5">
      <Icone className={`size-3.5 ${sincronizando ? 'animate-spin' : ''}`} aria-hidden />
      <span className="max-sm:sr-only">{texto}</span>
    </Badge>
  )
}
