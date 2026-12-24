import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { usePeople } from '@/hooks/use-people'
import { contributions } from '@/lib/data/store'
import { formatarData, formatarMoeda } from '@/lib/finance'
import { guardadoPorPessoa } from '@/lib/goals'
import type { Goal, GoalContribution } from '@/lib/types'
import { ContributionFormDialog } from './ContributionForm'
import { usePlanoMensal } from './PlanoDoMes'

/** Quanto cada um guardou (e quanto falta, nas metas de viagem) e o histórico de aportes, com edição e exclusão. */
export function ListaAportes({ meta, aportes }: { meta: Goal; aportes: GoalContribution[] }) {
  const pessoas = usePeople()
  const plano = usePlanoMensal(meta)
  const [editando, setEditando] = useState<GoalContribution>()
  const por = guardadoPorPessoa(aportes)
  return (
    <div className="grid gap-6" data-testid="lista-aportes">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {(['hugo', 'cecilia'] as const).map((p) => {
          const x = plano?.pessoas[p]
          return (
            <div key={p} className="grid content-start gap-3 rounded-lg bg-muted p-4">
              <dt className="flex min-w-0 items-center gap-2 font-medium"><PessoaAvatar person={p} className="size-7 shrink-0 bg-background text-[10px]" /><span className="truncate">{pessoas[p]}</span></dt>
              <dd>
                <p className="text-lg font-semibold"><AnimatedNumber valor={por[p]} /></p>
                <p className="mt-0.5 text-muted-foreground tabular-nums">{x ? (x.falta > 0 ? `Faltam ${formatarMoeda(x.falta)}` : 'Parte completa') : 'Já guardado'}</p>
              </dd>
            </div>
          )
        })}
      </dl>
      <section className="grid gap-1">
        <h3 className="text-sm font-medium">Valores guardados</h3>
        {aportes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum valor guardado ainda.</p> : (
          <ul className="divide-y text-sm">
            {aportes.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <PessoaAvatar person={a.person} className="size-8 shrink-0 text-[11px]" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{pessoas[a.person]}</p>
                  <p className="break-words text-muted-foreground">{formatarData(a.contributed_on)}{a.note && `, ${a.note}`}</p>
                </div>
                <p className="shrink-0 font-medium tabular-nums">{formatarMoeda(a.amount)}</p>
                <div className="-mr-2 flex shrink-0">
                  <IconButton label="Editar valor guardado" onClick={() => setEditando(a)}><Pencil aria-hidden /></IconButton>
                  <ConfirmDelete titulo="Excluir este valor?" descricao="O total guardado será recalculado." aoConfirmar={() => contributions.remove(a.id)}>
                    <IconButton label="Excluir valor guardado"><Trash2 aria-hidden /></IconButton>
                  </ConfirmDelete>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {editando && <ContributionFormDialog aberto aoMudar={(a) => !a && setEditando(undefined)} meta={meta} aporte={editando} />}
    </div>
  )
}
