import { zodResolver } from '@hookform/resolvers/zod'
import { Check } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { avisoDeValorGuardado } from '@/lib/avisos'
import { corPessoa } from '@/lib/pessoas'
import { cn } from '@/lib/utils'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'sonner'
import { FormDate, FormInput } from '@/components/FormFields'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { useAuth } from '@/lib/auth'
import { usePeople } from '@/hooks/use-people'
import { contributions, notificarParceiro } from '@/lib/data/store'
import { formatarMoeda, hojeISO } from '@/lib/finance'
import { PESSOAS_DO_PLANO } from '@/lib/planoMensal'
import { usePlanoMensal } from './PlanoDoMes'
import type { Goal, GoalContribution, Person } from '@/lib/types'

const schema = z.object({
  amount: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Informe um valor maior que zero.'),
  contributed_on: z.string().min(1, 'Informe a data.'),
  person: z.string(),
  note: z.string(),
})
type Valores = z.infer<typeof schema>

type Props = { aberto: boolean; aoMudar: (a: boolean) => void; meta: Goal; aporte?: GoalContribution }

/** "Guardar valor": aporte numa meta financeira. Aporte não é gasto e não entra no acerto de contas. */
export function ContributionFormDialog(props: Props) {
  return (
    <ResponsiveDialog aberto={props.aberto} aoMudar={props.aoMudar} titulo={props.aporte ? 'Editar valor guardado' : 'Guardar valor'} descricao={props.meta.title}>
      {props.aberto && <Formulario {...props} aoFechar={() => props.aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ meta, aporte, aoFechar }: Props & { aoFechar: () => void }) {
  const pessoas = usePeople()
  const { pessoa } = useAuth()
  const plano = usePlanoMensal(meta) // só metas de viagem têm a parte de cada um
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: { amount: aporte?.amount.toString() ?? '', contributed_on: aporte?.contributed_on ?? hojeISO(), person: aporte?.person ?? pessoa ?? 'hugo', note: aporte?.note ?? '' },
  })
  function salvar(v: Valores) {
    const dados = { goal_id: meta.id, amount: lerNumero(v.amount), contributed_on: v.contributed_on, person: v.person as Person, note: v.note.trim() }
    if (aporte) contributions.update(aporte.id, dados)
    else {
      contributions.insert(dados)
      notificarParceiro('meta', (quem, para) => avisoDeValorGuardado(quem, { valor: dados.amount, meta: meta.title, guardado: contributions.all().filter((a) => a.goal_id === meta.id).reduce((s, a) => s + a.amount, 0), alvo: meta.target_amount, seu: dados.person === para }), meta.trip_id ? `/viagens/${meta.trip_id}` : '/metas')
    }
    toast.success(`${formatarMoeda(dados.amount)} guardados.`)
    aoFechar()
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4" noValidate>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormInput control={form.control} name="amount" label="Valor (R$)" inputMode="decimal" autoFocus />
          <FormDate control={form.control} name="contributed_on" label="Data" />
        </div>
        <FormField control={form.control} name="person" render={({ field }) => (
          <FormItem className="min-w-0">
            <FormLabel>Quem guardou</FormLabel>
            <FormControl>
              <RadioGroup value={field.value} onValueChange={field.onChange} aria-label="Quem guardou" className="grid grid-cols-2 gap-2">
                {(['hugo', 'cecilia'] as const).map((p) => (
                  <Label key={p} htmlFor={`quem-${p}`} className={cn('relative flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-2.5 font-normal shadow-xs transition-[box-shadow,border-color] md:h-9 has-[[data-state=checked]]:border-transparent has-[[data-state=checked]]:ring-2 has-[:focus-visible]:ring-ring', field.value === p && corPessoa[p].anel)}>
                    <RadioGroupItem id={`quem-${p}`} value={p} className="absolute inset-0 size-full rounded-md border-0 opacity-0 shadow-none" />
                    <PessoaAvatar person={p} className="size-6 shrink-0 text-[10px]" />
                    <span className="min-w-0 flex-1 truncate" title={pessoas[p]}>{pessoas[p]}</span>
                    <Check className={cn('size-4 shrink-0', field.value === p ? 'opacity-100' : 'opacity-0')} aria-hidden />
                  </Label>
                ))}
              </RadioGroup>
            </FormControl>
            {plano && (
              <ul className="grid grid-cols-2 gap-2 pt-1 text-sm tabular-nums" aria-label="Quanto falta para cada um" data-testid="falta-de-cada-um">
                {PESSOAS_DO_PLANO.map((p) => (
                  <li key={p} className="min-w-0 px-0.5">
                    <p className="font-medium"><span className="sr-only">{pessoas[p]}: </span>{plano.pessoas[p].falta > 0 ? `Faltam ${formatarMoeda(plano.pessoas[p].falta)}` : 'Meta completa'}</p>
                    <p className="text-xs text-muted-foreground">{formatarMoeda(plano.pessoas[p].guardado)} de {formatarMoeda(plano.pessoas[p].alvo)}</p>
                  </li>
                ))}
              </ul>
            )}
          </FormItem>
        )} />
        <FormInput control={form.control} name="note" label="Observação (opcional)" />
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Salvar</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}
