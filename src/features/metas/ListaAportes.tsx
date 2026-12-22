import { Pencil, Trash2 } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useState } from 'react'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { corPessoa } from '@/lib/pessoas'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePeople } from '@/hooks/use-people'
import { contributions } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import { guardadoPorPessoa } from '@/lib/goals'
import type { Goal, GoalContribution } from '@/lib/types'
import { ContributionFormDialog } from './ContributionForm'

/** Quanto cada um guardou e o histórico de aportes, com edição e exclusão. */
export function ListaAportes({ meta, aportes }: { meta: Goal; aportes: GoalContribution[] }) {
  const pessoas = usePeople()
  const [editando, setEditando] = useState<GoalContribution>()
  const por = guardadoPorPessoa(aportes)
  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {(['hugo', 'cecilia'] as const).map((p) => (
          <div key={p} className="flex items-center gap-2"><PessoaAvatar person={p} anel className="size-7 text-[10px]" /><div><dt className="text-muted-foreground">{pessoas[p]} guardou</dt><dd className="font-semibold"><AnimatedNumber valor={por[p]} /></dd></div></div>
        ))}
      </dl>
      {aportes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum valor guardado ainda.</p> : (
        <Table>
          <TableHeader><TableRow className="[&>th]:h-9"><TableHead>Data</TableHead><TableHead>Quem</TableHead><TableHead className="text-right">Valor</TableHead><TableHead className="w-24"><span className="sr-only">Ações</span></TableHead></TableRow></TableHeader>
          <TableBody>
            {aportes.map((a) => (
              <TableRow key={a.id} className="[&>td]:py-1.5">
                <TableCell>{formatarData(a.contributed_on)}{a.note && <span className="block text-xs text-muted-foreground">{a.note}</span>}</TableCell>
                <TableCell><span className="inline-flex items-center gap-1.5"><span aria-hidden className={`size-2.5 rounded-full ${corPessoa[a.person].fundo}`} />{pessoas[a.person]}</span></TableCell>
                <TableCell className="text-right"><AnimatedNumber valor={a.amount} /></TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <IconButton label="Editar valor guardado" onClick={() => setEditando(a)}><Pencil aria-hidden /></IconButton>
                  <ConfirmDelete titulo="Excluir este valor?" descricao="O total guardado será recalculado." aoConfirmar={() => contributions.remove(a.id)}>
                    <IconButton label="Excluir valor guardado"><Trash2 aria-hidden /></IconButton>
                  </ConfirmDelete>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {editando && <ContributionFormDialog aberto aoMudar={(a) => !a && setEditando(undefined)} meta={meta} aporte={editando} />}
    </div>
  )
}
