import { useEffect } from 'react'
import { toast } from 'sonner'
import { contributions, goals, trips } from '@/lib/data/store'
import { percentual, progressoQuantidade, totalGuardado } from '@/lib/goals'

/** Ao chegar em 100%, marca a meta como concluída e avisa com um toast. Fica montado no app inteiro. */
export function GoalWatcher() {
  const metas = goals.useRows()
  const aportes = contributions.useRows()
  const viagens = trips.useRows()
  useEffect(() => {
    for (const m of metas) {
      if (m.status !== 'ativa') continue
      const pct = m.kind === 'quantidade' ? progressoQuantidade(m, viagens).pct : percentual(totalGuardado(aportes.filter((a) => a.goal_id === m.id)), m.target_amount ?? 0)
      if (pct >= 100) {
        goals.update(m.id, { status: 'concluida' })
        toast.success(`Meta concluída: ${m.title}`)
      }
    }
  }, [metas, aportes, viagens])
  return null
}
