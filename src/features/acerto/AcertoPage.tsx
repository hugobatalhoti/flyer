import { AcoesDoCard } from '@/components/AcoesDoCard'
import { HandCoins, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { Flag } from '@/components/Flag'
import { IconButton } from '@/components/IconButton'
import { PageHeader } from '@/components/PageHeader'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Carregavel } from '@/components/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePeople } from '@/hooks/use-people'
import { avisoDeAcerto } from '@/lib/avisos'
import { expenses, notificarParceiro, settlements, trips } from '@/lib/data/store'
import { calcularSaldo, formatarData, formatarMoeda, hojeISO, totalGasto } from '@/lib/finance'
import type { Person } from '@/lib/types'

type Alvo = { tripId: string | null; titulo: string; devedor: Person; credor: Person; sugestao: number }

/** Tela "Acerto de contas": saldo geral, detalhe por viagem e registro de pagamentos. */
export function AcertoPage() {
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const acertos = settlements.useRows()
  const pessoas = usePeople()
  const [alvo, setAlvo] = useState<Alvo | null>(null)
  const [valor, setValor] = useState('')
  const saldo = calcularSaldo(gastos, acertos)
  const porViagem = useMemo(() => viagens.map((t) => {
    const g = gastos.filter((x) => x.trip_id === t.id), a = acertos.filter((x) => x.trip_id === t.id)
    return { t, total: totalGasto(g), saldo: calcularSaldo(g, a), temGastos: g.length > 0 }
  }).filter((x) => x.temGastos || x.saldo).sort((a, b) => b.t.start_date.localeCompare(a.t.start_date)), [viagens, gastos, acertos])
  const historico = [...acertos].sort((a, b) => b.paid_on.localeCompare(a.paid_on))

  const abrir = (a: Alvo) => { setAlvo(a); setValor(String(a.sugestao).replace('.', ',')) }
  function registrar() {
    if (!alvo) return
    const v = Number(valor.replace(/\./g, '').replace(',', '.'))
    if (!(v > 0)) { toast.error('Informe um valor maior que zero.'); return }
    settlements.insert({ trip_id: alvo.tripId, from_person: alvo.devedor, to_person: alvo.credor, amount: v, paid_on: hojeISO() })
    const falta = calcularSaldo(expenses.all(), settlements.all())
    notificarParceiro('gasto', () => avisoDeAcerto({ devedor: pessoas[alvo.devedor], valor: v, resta: falta?.devedor === alvo.devedor ? falta.valor : 0 }), '/acerto')
    toast.success('Pagamento registrado.')
    setAlvo(null)
  }

  return (
    <>
      <PageHeader titulo="Acerto de contas" descricao="Quem deve a quem, no geral e em cada viagem." />
      <Carregavel>
        <div className="grid max-w-3xl gap-6">
          <Card>
            <CardHeader><CardDescription>Saldo geral (todas as viagens)</CardDescription><CardTitle className="text-3xl">{saldo ? <AnimatedNumber valor={saldo.valor} /> : 'Tudo certo'}</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <p className="text-sm text-muted-foreground">{saldo ? `${pessoas[saldo.devedor]} deve a ${pessoas[saldo.credor]}.` : 'Ninguém deve nada.'} Total gasto: {formatarMoeda(totalGasto(gastos))}.</p>
              {saldo && <AcoesDoCard><Button className="h-11" onClick={() => abrir({ tripId: null, titulo: 'Acerto geral', devedor: saldo.devedor, credor: saldo.credor, sugestao: saldo.valor })}><HandCoins aria-hidden />Registrar pagamento</Button></AcoesDoCard>}
            </CardContent>
          </Card>

          <section aria-label="Por viagem" className="grid gap-3">
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Por viagem</h2>
            {porViagem.length === 0 && <p className="text-sm text-muted-foreground">Quando vocês registrarem gastos, o acerto de cada viagem aparece aqui.</p>}
            <ul className="grid gap-2">
              {porViagem.map(({ t, total, saldo: s }) => (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl ring-1 ring-border bg-card p-4">
                  <Flag code={t.country_code} className="h-5 w-7 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{t.name}</p>
                    <p className="text-sm text-muted-foreground">{s ? `${pessoas[s.devedor]} deve ${formatarMoeda(s.valor)} a ${pessoas[s.credor]}` : 'Em dia'} · gasto {formatarMoeda(total)}</p>
                  </div>
                  {s && <Button variant="outline" className="h-11 shrink-0" onClick={() => abrir({ tripId: t.id, titulo: t.name, devedor: s.devedor, credor: s.credor, sugestao: s.valor })}>Pagar</Button>}
                </li>
              ))}
            </ul>
          </section>

          {historico.length > 0 && (
            <section aria-label="Pagamentos já feitos" className="grid gap-3">
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Pagamentos já feitos</h2>
              <ul className="divide-y rounded-2xl ring-1 ring-border bg-card">
                {historico.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 px-4 py-2">
                    <span className="min-w-0 text-sm">{formatarData(a.paid_on)} · {pessoas[a.from_person]} pagou {formatarMoeda(a.amount)} a {pessoas[a.to_person]}{a.trip_id ? ` · ${viagens.find((t) => t.id === a.trip_id)?.name ?? ''}` : ''}</span>
                    <ConfirmDelete titulo="Desfazer este pagamento?" descricao="O saldo volta a considerar este valor como devido." aoConfirmar={() => settlements.remove(a.id)}>
                      <IconButton label="Desfazer pagamento" className="size-11"><Trash2 aria-hidden /></IconButton>
                    </ConfirmDelete>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </Carregavel>
      <ResponsiveDialog aberto={!!alvo} aoMudar={(a) => !a && setAlvo(null)} titulo="Registrar pagamento" descricao={alvo ? `${alvo.titulo}: ${pessoas[alvo.devedor]} paga a ${pessoas[alvo.credor]}.` : ''}>
        <div className="grid gap-2 pt-1">
          <Label htmlFor="valor-acerto">Valor pago (R$)</Label>
          <Input id="valor-acerto" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>
        <RodapeForm><Button variant="outline" className="h-11" onClick={() => setAlvo(null)}>Cancelar</Button><Button className="h-11" onClick={registrar}>Registrar</Button></RodapeForm>
      </ResponsiveDialog>
    </>
  )
}
