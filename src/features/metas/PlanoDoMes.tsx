import { CheckCircle2, X } from 'lucide-react'
import { toast } from 'sonner'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Button } from '@/components/ui/button'
import { usePeople } from '@/hooks/use-people'
import { avisoDeValorGuardado } from '@/lib/avisos'
import { useAuth } from '@/lib/auth'
import { contributions, goals, notificarParceiro, trips } from '@/lib/data/store'
import { formatarMoeda, hojeISO } from '@/lib/finance'
import { nomeDoMes, PESSOAS_DO_PLANO, planoMensal, type RespostaDoMes } from '@/lib/planoMensal'
import { cn } from '@/lib/utils'
import type { Goal, Person } from '@/lib/types'

export function usePlanoMensal(meta: Goal) {
  const aportes = contributions.useRows()
  const viagens = trips.useRows()
  return planoMensal(meta, aportes, hojeISO(), viagens.find((t) => t.id === meta.trip_id))
}

/** Lê a meta na hora de gravar: a resposta do outro pode ter chegado enquanto a tela estava aberta. */
const respostasDe = (id: string) => goals.all().find((g) => g.id === id)?.monthly_checks ?? {}
function gravar(meta: Goal, mes: string, eu: Person, r: RespostaDoMes | undefined) {
  const todas = respostasDe(meta.id), doMes = { ...todas[mes] }
  if (r) doMes[eu] = r
  else delete doMes[eu]
  goals.update(meta.id, { monthly_checks: { ...todas, [mes]: doMes } })
}

function desfazer(meta: Goal, mes: string, eu: Person) {
  const aporte = respostasDe(meta.id)[mes]?.[eu]?.aporte
  if (aporte) contributions.remove(aporte)
  gravar(meta, mes, eu, undefined)
  goals.update(meta.id, { status: 'ativa' })
}

function responder(meta: Goal, mes: string, eu: Person, valor: number, guardou: boolean) {
  const voltar = { action: { label: 'Desfazer', onClick: () => desfazer(meta, mes, eu) } }
  if (!guardou) {
    gravar(meta, mes, eu, { status: 'nao', valor })
    toast(`Sem problema: ${formatarMoeda(valor)} vão para o próximo mês.`, voltar)
    return
  }
  const aporte = contributions.insert({ goal_id: meta.id, amount: valor, contributed_on: hojeISO(), person: eu, note: `Parte de ${nomeDoMes(mes)}` }).id
  gravar(meta, mes, eu, { status: 'guardado', valor, aporte })
  notificarParceiro('meta', (quem) => avisoDeValorGuardado(quem, { valor, meta: meta.title, guardado: contributions.all().filter((a) => a.goal_id === meta.id).reduce((s, a) => s + a.amount, 0), alvo: meta.target_amount }), meta.trip_id ? `/viagens/${meta.trip_id}` : '/metas')
  toast.success(`Sua parte de ${nomeDoMes(mes)} foi guardada.`, voltar)
}

/** A parte de cada um neste mês. Cada pessoa confirma só a própria parte, na própria conta. */
export function PlanoDoMes({ meta, className = '', semDestaque }: { meta: Goal; className?: string; /** O card já tem um botão em destaque: aqui os dois ficam só com contorno */ semDestaque?: boolean }) {
  const plano = usePlanoMensal(meta)
  const pessoas = usePeople()
  const { pessoa: eu } = useAuth()
  if (!plano || plano.falta <= 0) return null
  return (
    <div className={cn('@container rounded-dentro bg-muted p-4', className)} data-testid="plano-do-mes">
        <ul className="grid gap-4 @[43rem]:flex @[43rem]:items-center @[43rem]:gap-0">
          {PESSOAS_DO_PLANO.map((p) => {
            const x = plano.pessoas[p], proxima = x.parcelas[0]
            const depois = proxima ? `${formatarMoeda(proxima.valor)} em ${nomeDoMes(proxima.mes)}` : x.falta > 0 ? `Faltam ${formatarMoeda(x.falta)}` : 'Parte completa'
            return (
              <li key={p} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-foreground/10 not-first:border-t not-first:pt-4 @[43rem]:flex-nowrap @[43rem]:not-first:ml-6 @[43rem]:not-first:border-t-0 @[43rem]:not-first:border-l @[43rem]:not-first:pt-0 @[43rem]:not-first:pl-6" data-testid={`parte-${p}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <PessoaAvatar person={p} className="size-8 text-xs" />
                  <div className="min-w-0 text-sm">
                    <p className="flex items-center gap-2 font-medium whitespace-nowrap">{pessoas[p]}
                      {x.situacao === 'guardado' && <><CheckCircle2 className="size-4 text-success" aria-hidden /><span className="sr-only">Guardado</span></>}
                      {x.situacao === 'nao' && <><X className="size-4 text-muted-foreground" aria-hidden /><span className="sr-only">Não guardou</span></>}
                      {x.situacao === 'aberto' && <span className="tabular-nums">· {formatarMoeda(x.aGuardar)}</span>}</p>
                    <p className="text-xs text-muted-foreground">{x.situacao === 'aberto' ? (x.acumulado > 0 ? `Inclui ${formatarMoeda(x.acumulado)} do mês anterior` : p === eu ? 'A guardar neste mês' : 'Ainda não confirmou') : x.falta > 0 && proxima ? `Próxima: ${depois}` : depois}</p>
                  </div>
                </div>
                {x.situacao === 'aberto' && p === eu ? (
                  <div className="flex w-full gap-2 *:flex-1 @sm:w-auto @sm:shrink-0">
                    <Button variant={semDestaque ? 'outline' : 'default'} className="min-h-11 md:min-h-8" size="sm" onClick={() => responder(meta, plano.mes, p, x.aGuardar, true)}>Guardei</Button>
                    <Button variant="outline" className="min-h-11 md:min-h-8" size="sm" onClick={() => responder(meta, plano.mes, p, x.aGuardar, false)}>Não guardei</Button>
                  </div>
                ) : (
                  <p className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
                    {p === eu && meta.monthly_checks?.[plano.mes]?.[p] && <Button variant="ghost" size="sm" className="-mr-2 min-h-11 md:min-h-8 @[43rem]:mr-0" onClick={() => desfazer(meta, plano.mes, p)}>Mudar</Button>}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
    </div>
  )
}
