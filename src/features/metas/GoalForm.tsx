import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FormDate, FormInput, FormSelect } from '@/components/FormFields'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { SecaoRecolhivel } from '@/components/SecaoRecolhivel'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { formatarMoeda } from '@/lib/finance'
import { totalDaMetaDoCasal } from '@/lib/goals'
import { diasParaCusto, paraCasal, resolverTotal, totalDaMeta, totalNaViagem } from '@/lib/metaCustos'
import { destinations, goals, trips } from '@/lib/data/store'
import { labels, type Goal, type GoalKind } from '@/lib/types'
import { custosParaEstado, custosVazios, estadoParaCustos, GastosPrevistos, type CustosEstado } from './GastosPrevistos'

const schema = z.object({
  kind: z.string(),
  title: z.string().trim().min(1, 'Dê um título à meta.'),
  target_amount: z.string(),
  target_quantity: z.string(),
  deadline: z.string(),
  year: z.string(),
  trip_id: z.string(),
  destination_id: z.string(),
}).superRefine((v, ctx) => {
  if (v.kind === 'quantidade') {
    if (!numeroValido(v.target_quantity) || lerNumero(v.target_quantity) < 1) ctx.addIssue({ code: 'custom', path: ['target_quantity'], message: 'Informe quantas viagens.' })
    if (!/^\d{4}$/.test(v.year)) ctx.addIssue({ code: 'custom', path: ['year'], message: 'Informe o ano (ex.: 2027).' })
  } else if (!numeroValido(v.target_amount) || lerNumero(v.target_amount) <= 0) ctx.addIssue({ code: 'custom', path: ['target_amount'], message: 'Informe o valor-alvo.' })
  if (v.kind === 'financeira_viagem' && v.trip_id === 'nenhuma' && v.destination_id === 'nenhum') ctx.addIssue({ code: 'custom', path: ['trip_id'], message: 'Escolha a viagem ou o destino.' })
})
type Valores = z.infer<typeof schema>

type Props = { aberto: boolean; aoMudar: (a: boolean) => void; meta?: Goal; tripId?: string }

export function GoalFormDialog(props: Props) {
  return (
    <ResponsiveDialog aberto={props.aberto} aoMudar={props.aoMudar} titulo={props.meta ? 'Editar meta do casal' : 'Nova meta do casal'} descricao="Uma meta é do casal: financeira (de uma viagem ou geral) ou de quantidade de viagens.">
      {props.aberto && <Formulario {...props} aoFechar={() => props.aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ meta, tripId, aoFechar }: Props & { aoFechar: () => void }) {
  const viagens = trips.useRows()
  const dests = destinations.useRows()
  const fixa = tripId ? viagens.find((t) => t.id === tripId) : undefined
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: meta?.kind ?? (fixa ? 'financeira_viagem' : 'financeira_geral'), title: meta?.title ?? (fixa ? `Viagem: ${fixa.name}` : ''),
      // Em meta de viagem o campo é o "antes da viagem"; nas demais, o valor-alvo.
      target_amount: (meta?.kind === 'financeira_viagem' ? (meta.base_amount ?? meta.target_amount) : meta?.target_amount)?.toString() ?? (fixa?.budget ? String(fixa.budget) : ''),
      target_quantity: meta?.target_quantity?.toString() ?? '',
      deadline: meta?.deadline ?? fixa?.start_date ?? '', year: meta?.year?.toString() ?? String(new Date().getFullYear() + (new Date().getMonth() > 9 ? 1 : 0)),
      trip_id: meta?.trip_id ?? fixa?.id ?? 'nenhuma', destination_id: meta?.destination_id ?? 'nenhum',
    },
  })
  const kind = form.watch('kind') as GoalKind
  const ehViagem = kind === 'financeira_viagem'
  const [porPessoa, setPorPessoa] = useState(false)
  const valorDigitado = form.watch('target_amount')
  const informado = numeroValido(valorDigitado) ? lerNumero(valorDigitado) : 0

  const tripEscolhida = form.watch('trip_id')
  const viagemDaMeta = viagens.find((t) => t.id === (fixa?.id ?? (tripEscolhida !== 'nenhuma' ? tripEscolhida : '')))
  const dias = diasParaCusto(viagemDaMeta?.start_date, viagemDaMeta?.end_date)
  const [custos, setCustos] = useState<CustosEstado>(() => (meta?.planned_costs ? custosParaEstado(meta.planned_costs) : custosVazios()))
  // Total digitado à mão (null = usar o calculado). Ao editar, só vale como manual se difere da soma salva.
  const [manual, setManual] = useState<string | null>(() => {
    if (!meta || meta.kind !== 'financeira_viagem' || meta.target_amount == null) return null
    const calc = totalDaMeta(meta.base_amount ?? meta.target_amount, meta.planned_costs ?? {}, dias)
    return Math.round(calc * 100) !== Math.round(meta.target_amount * 100) ? String(meta.target_amount).replace('.', ',') : null
  })
  const antes = paraCasal(informado, porPessoa)
  const custosCasal = estadoParaCustos(custos, porPessoa)
  const naViagem = totalNaViagem(custosCasal, dias)
  const calculado = totalDaMeta(antes, custosCasal, dias)
  const final = resolverTotal(calculado, manual != null && numeroValido(manual) ? lerNumero(manual) : null)
  const sugerido = viagemDaMeta?.budget ?? 0

  /** Sugere valor-alvo e prazo a partir do orçamento da viagem ou do destino. */
  function sugerirViagem(id: string) {
    const t = viagens.find((x) => x.id === id)
    if (!t) return
    form.setValue('destination_id', 'nenhum')
    if (t.budget) { setPorPessoa(false); form.setValue('target_amount', String(t.budget)) }
    form.setValue('deadline', t.start_date)
    if (!form.getValues('title')) form.setValue('title', `Viagem: ${t.name}`)
  }
  function sugerirDestino(id: string) {
    const d = dests.find((x) => x.id === id)
    if (!d) return
    form.setValue('trip_id', 'nenhuma')
    if (d.estimated_budget) { setPorPessoa(false); form.setValue('target_amount', String(d.estimated_budget)) }
    if (!form.getValues('title')) form.setValue('title', `Viagem: ${d.place}`)
  }

  function salvar(v: Valores) {
    const quant = v.kind === 'quantidade'
    const viagem = v.kind === 'financeira_viagem'
    const geral = totalDaMetaDoCasal(lerNumero(v.target_amount), porPessoa)
    const dados = {
      kind: v.kind as GoalKind, title: v.title.trim(),
      target_amount: quant ? null : viagem ? final.total : geral,
      base_amount: quant ? null : viagem ? antes : geral,
      planned_costs: !quant && viagem ? custosCasal : {},
      target_quantity: quant ? Math.round(lerNumero(v.target_quantity)) : null,
      deadline: !quant && v.deadline ? v.deadline : null, year: quant ? Number(v.year) : null,
      trip_id: viagem && v.trip_id !== 'nenhuma' ? v.trip_id : null,
      destination_id: viagem && v.destination_id !== 'nenhum' ? v.destination_id : null,
    }
    if (meta) goals.update(meta.id, dados)
    else goals.insert({ ...dados, status: 'ativa', scope: 'casal' })
    aoFechar()
  }

  const rotuloValor = ehViagem ? (porPessoa ? 'Antes da viagem, por pessoa (R$)' : 'Antes da viagem (R$)') : porPessoa ? 'Valor por pessoa (R$)' : 'Valor-alvo do casal (R$)'
  const ajuda = ehViagem
    ? sugerido > 0 && !porPessoa ? `Orçamento escolhido: ${formatarMoeda(sugerido)}. Pode editar; os gastos na viagem entram abaixo.` : 'Reservas, passagens e hospedagem pagas antes de viajar.'
    : undefined

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid min-w-0 gap-4" noValidate>
        {!fixa && !meta && <FormSelect control={form.control} name="kind" label="Tipo de meta" options={Object.entries(labels.goalKind).map(([valor, rotulo]) => ({ valor, rotulo }))} />}
        <FormInput control={form.control} name="title" label="Título" placeholder={kind === 'quantidade' ? 'Ex.: Fazer 3 viagens em 2027' : 'Ex.: Reserva de viagens de 2027'} />
        {ehViagem && !fixa && (
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormSelect control={form.control} name="trip_id" label="Viagem" aoMudar={sugerirViagem} options={[{ valor: 'nenhuma', rotulo: 'Nenhuma' }, ...viagens.map((t) => ({ valor: t.id, rotulo: t.name }))]} />
            <FormSelect control={form.control} name="destination_id" label="Ou destino" aoMudar={sugerirDestino} options={[{ valor: 'nenhum', rotulo: 'Nenhum' }, ...dests.map((d) => ({ valor: d.id, rotulo: d.place }))]} />
          </div>
        )}
        {kind === 'quantidade' ? (
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormInput control={form.control} name="target_quantity" label="Quantas viagens" inputMode="numeric" description="Conta as viagens reservadas ou concluídas do ano." />
            <FormInput control={form.control} name="year" label="Ano" inputMode="numeric" />
          </div>
        ) : (
          <>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <FormInput control={form.control} name="target_amount" label={rotuloValor} inputMode="decimal" description={ajuda} />
              <FormDate control={form.control} name="deadline" label="Prazo" />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center gap-2"><Switch id="por-pessoa" checked={porPessoa} onCheckedChange={setPorPessoa} /><Label htmlFor="por-pessoa" className="font-normal">Informar por pessoa</Label></div>
              {porPessoa && informado > 0 && <p className="text-sm text-muted-foreground" aria-live="polite">{formatarMoeda(informado)} por pessoa = <strong className="text-foreground">{formatarMoeda(totalDaMetaDoCasal(informado, true))}</strong> para o casal</p>}
            </div>
          </>
        )}

        {ehViagem && (
          <>
            <div className="rounded-lg ring-1 ring-border px-3 py-1">
              <SecaoRecolhivel id="meta-gastos-previstos" titulo="Gastos previstos na viagem" padraoAberta>
                <p className="mb-3 text-xs text-muted-foreground">Estimativa do que vocês vão gastar lá. {viagemDaMeta ? `Contando ${dias} ${dias === 1 ? 'dia' : 'dias'} de viagem.` : 'Sem datas da viagem, os valores por dia contam 1 dia.'}</p>
                <GastosPrevistos estado={custos} aoMudar={setCustos} porPessoa={porPessoa} dias={dias} />
              </SecaoRecolhivel>
            </div>
            <dl className="grid gap-2 rounded-lg bg-muted px-3 py-3 text-sm" aria-live="polite">
              <div className="flex items-baseline justify-between gap-3"><dt className="min-w-0">Antes da viagem <span className="text-muted-foreground">(orçamento escolhido)</span></dt><dd className="shrink-0 font-medium">{formatarMoeda(antes)}</dd></div>
              <div className="flex items-baseline justify-between gap-3"><dt className="min-w-0">Na viagem <span className="text-muted-foreground">(estimativa)</span></dt><dd className="shrink-0 font-medium">{formatarMoeda(naViagem)}</dd></div>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                <dt className="font-semibold"><Label htmlFor="total-meta" className="font-semibold">Total da meta (R$)</Label></dt>
                <dd className="w-40 max-w-full"><Input id="total-meta" inputMode="decimal" className="text-right font-semibold" value={manual ?? String(calculado).replace('.', ',')} onChange={(e) => setManual(e.target.value)} /></dd>
              </div>
              {final.manual ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">Você mudou o total. A soma calculada é {formatarMoeda(calculado)}.</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => setManual(null)}>Usar valor calculado</Button>
                </div>
              ) : <p className="text-xs text-muted-foreground">O total é a soma das duas linhas. Dá para ajustar à mão.</p>}
            </dl>
          </>
        )}
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Salvar</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}
