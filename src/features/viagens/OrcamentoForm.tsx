import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Chip } from '@/components/Chip'
import { Estrelas } from '@/components/Estrelas'
import { FormInput, FormSelect, FormTextarea } from '@/components/FormFields'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SecaoRecolhivel } from '@/components/SecaoRecolhivel'
import { noitesDaViagem, opcoesDisponiveis, reconciliarSelecoes, tipoCompativel, totalAdicionais, totalCasal, valorPorPessoa, type Selecoes } from '@/lib/budgets'
import { temHorarios } from '@/lib/horarios'
import { buscarCotacao } from '@/lib/cambio'
import { categoriasOrcamento, tiposPorCategoria } from '@/lib/catalogos/orcamento'
import { salvarOrcamento, salvarOpcaoPersonalizada } from '@/lib/data/orcamentos'
import { budgetCustom } from '@/lib/data/store'
import { formatarMoeda } from '@/lib/finance'
import { currencies, labels, type Budget, type BudgetCategory, type BudgetField, type CustoAdicional, type Currency, type Horarios, type Trip } from '@/lib/types'
import { CustosAdicionais } from './CustosAdicionais'
import { HorariosOrcamento } from './HorariosOrcamento'

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome ao orçamento.'),
  kind: z.string().min(1),
  amount: z.string().refine((v) => numeroValido(v) && lerNumero(v) >= 0, 'Informe o valor.'),
  currency: z.string(),
  exchange_rate: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Cotação inválida.'),
  link: z.string().trim().refine((v) => v === '' || /^https?:\/\/\S+\.\S+/i.test(v), 'Use um link completo, começando com http:// ou https://.'),
  notes: z.string(),
})
type Valores = z.infer<typeof schema>

type Props = { aberto: boolean; aoMudar: (a: boolean) => void; viagem: Trip; orcamento?: Budget; categoria?: BudgetCategory }

export function OrcamentoFormDialog(props: Props) {
  return (
    <ResponsiveDialog largo aberto={props.aberto} aoMudar={props.aoMudar} titulo={props.orcamento ? 'Editar orçamento' : 'Novo orçamento'} descricao="Uma alternativa para comparar dentro da categoria escolhida.">
      {props.aberto && <Formulario {...props} aoFechar={() => props.aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

const nota1 = (n: number) => String(n).replace('.', ',')

function Formulario({ viagem, orcamento, categoria: catInicial, aoFechar }: Props & { aoFechar: () => void }) {
  const custom = budgetCustom.useRows()
  const [categoria, setCategoria] = useState<BudgetCategory>(orcamento?.category ?? catInicial ?? 'hospedagem')
  const [porPessoa, setPorPessoa] = useState(orcamento?.per_person ?? false)
  const [qualidade, setQualidade] = useState<number | null>(orcamento?.quality ?? null)
  const [sel, setSel] = useState<Selecoes>({ includes: orcamento?.includes ?? [], pros: orcamento?.pros ?? [], cons: orcamento?.cons ?? [] })
  const [extras, setExtras] = useState<CustoAdicional[]>(orcamento?.extras ?? [])
  const [horarios, setHorarios] = useState<Horarios>(orcamento?.schedule ?? {})
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: orcamento?.name ?? '', kind: orcamento?.kind ?? tiposPorCategoria[categoria][0], amount: orcamento ? String(orcamento.amount) : '',
      currency: orcamento?.currency ?? 'BRL', exchange_rate: String(orcamento?.exchange_rate ?? 1), link: orcamento?.link ?? '', notes: orcamento?.notes ?? '',
    },
  })
  const [kind, moeda, valor, cotacao] = form.watch(['kind', 'currency', 'amount', 'exchange_rate'])

  /** Trocar categoria ou tipo: mantém os chips compatíveis, remove os outros e avisa. */
  function reconciliar(cat: BudgetCategory, tipo: string) {
    const r = reconciliarSelecoes(sel, cat, tipo, custom)
    setSel(r.mantidos)
    if (r.removidos.length) toast.info(`Removi ${r.removidos.length === 1 ? '1 item' : `${r.removidos.length} itens`} que não se aplica${r.removidos.length === 1 ? '' : 'm'} a esta escolha.`, { description: r.removidos.join(', ') })
  }
  function trocarCategoria(c: BudgetCategory) {
    if (c === categoria) return
    const tipo = tipoCompativel(kind, tiposPorCategoria[c])
    setCategoria(c); form.setValue('kind', tipo)
    reconciliar(c, tipo)
  }
  async function cotar(m: Currency) {
    if (m === 'BRL') return form.setValue('exchange_rate', '1')
    try { form.setValue('exchange_rate', String(Number((await buscarCotacao(m)).toPrecision(6)))) } catch { /* o campo de cotação fica editável */ }
  }

  const bruto = { amount: numeroValido(valor) ? lerNumero(valor) : 0, currency: moeda as Currency, exchange_rate: numeroValido(cotacao) ? lerNumero(cotacao) : 1, per_person: porPessoa, extras }
  const totalDoCasal = totalCasal(bruto)
  const adicionais = totalAdicionais(bruto)
  const noites = noitesDaViagem(viagem.start_date, viagem.end_date)

  function criarOpcao(campo: BudgetField, texto: string) {
    const t = texto.trim()
    if (!t) return
    salvarOpcaoPersonalizada(campo, categoria, campo === 'includes' && categoria === 'passagem' ? kind : null, t)
    setSel((s) => (s[campo].some((x) => x.toLowerCase() === t.toLowerCase()) ? s : { ...s, [campo]: [...s[campo], t] }))
  }
  const alternar = (campo: BudgetField, item: string, on: boolean) => setSel((s) => ({ ...s, [campo]: on ? [...s[campo], item] : s[campo].filter((x) => x !== item) }))

  function salvar(v: Valores) {
    salvarOrcamento(viagem.id, {
      name: v.name.trim(), category: categoria, kind: v.kind, amount: lerNumero(v.amount), currency: v.currency as Currency, exchange_rate: lerNumero(v.exchange_rate),
      per_person: porPessoa, quality: qualidade, link: v.link.trim(), includes: sel.includes, pros: sel.pros, cons: sel.cons, notes: v.notes.trim(),
      extras, schedule: horarios,
    }, orcamento)
    toast.success(orcamento ? 'Orçamento atualizado.' : 'Orçamento criado.')
    aoFechar()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-5 pb-0" noValidate>
        <div className="grid gap-2">
          <Label id="rot-cat">Categoria</Label>
          <Tabs value={categoria} onValueChange={(v) => trocarCategoria(v as BudgetCategory)}>
            <TabsList aria-labelledby="rot-cat" className="w-full justify-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categoriasOrcamento.map((c) => <TabsTrigger key={c} value={c}>{labels.budgetCategory[c]}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <FormSelect control={form.control} name="kind" label="Tipo" options={tiposPorCategoria[categoria].map((t) => ({ valor: t, rotulo: t }))} aoMudar={(t) => reconciliar(categoria, t)} />
        <FormInput control={form.control} name="name" label="Nome" placeholder={categoria === 'hospedagem' ? 'Ex.: Hotel Centro' : categoria === 'passagem' ? 'Ex.: LATAM ida e volta' : 'Ex.: Passeio às cataratas'} />

        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-medium">Valor</legend>
          <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3">
            <FormInput control={form.control} name="amount" label="Valor" inputMode="decimal" />
            <FormSelect control={form.control} name="currency" label="Moeda" options={currencies.map((c) => ({ valor: c, rotulo: c }))} aoMudar={(m) => void cotar(m as Currency)} />
            {moeda !== 'BRL' && <div className="col-span-2 sm:col-span-1"><FormInput control={form.control} name="exchange_rate" label="Cotação (R$)" inputMode="decimal" /></div>}
          </div>
          <RadioGroup value={porPessoa ? 'pessoa' : 'casal'} onValueChange={(v) => setPorPessoa(v === 'pessoa')} aria-label="O valor informado é" className="grid-cols-1 gap-2 sm:grid-cols-2">
            <Label htmlFor="v-casal" className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 font-normal"><RadioGroupItem id="v-casal" value="casal" />Valor para o casal</Label>
            <Label htmlFor="v-pessoa" className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 font-normal"><RadioGroupItem id="v-pessoa" value="pessoa" />Valor por pessoa</Label>
          </RadioGroup>
          <p className="rounded-md bg-muted px-3 py-2 text-sm" aria-live="polite">
            <strong>{formatarMoeda(totalDoCasal)}</strong> para o casal · {formatarMoeda(valorPorPessoa(totalDoCasal))} por pessoa
            {adicionais > 0 && <span className="block text-muted-foreground">inclui {formatarMoeda(adicionais)} em adicionais</span>}
            {categoria === 'hospedagem' && <> · {formatarMoeda(totalDoCasal / noites)} por noite ({noites} {noites === 1 ? 'noite' : 'noites'})</>}
          </p>
        </fieldset>

        <FormInput control={form.control} name="link" label="Link (opcional)" inputMode="url" placeholder="https://" />

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="qualidade">Qualidade</Label>
            <span className="flex items-center gap-2 text-sm"><Estrelas nota={qualidade} /><span className="min-w-14 text-right font-medium">{qualidade == null ? 'Sem nota' : `${nota1(qualidade)} de 10`}</span></span>
          </div>
          <Slider id="qualidade" min={0} max={10} step={0.5} value={[qualidade ?? 0]} onValueChange={([v]) => setQualidade(v)} aria-label="Nota de qualidade de 0 a 10" className="py-2" />
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs text-muted-foreground">Booking usa 0 a 10; Airbnb e Google usam 0 a 5 (multiplique por 2).</p>
            {qualidade != null && <Button type="button" variant="ghost" size="sm" onClick={() => setQualidade(null)}>Limpar</Button>}
          </div>
        </div>

        <div className="grid gap-1 divide-y">
        <CampoChips padraoAberta titulo="Incluso" campo="includes" categoria={categoria} tipo={kind} custom={custom} selecionados={sel.includes} aoAlternar={alternar} aoCriar={criarOpcao} />
        <CampoChips titulo="Prós" campo="pros" categoria={categoria} tipo={kind} custom={custom} selecionados={sel.pros} aoAlternar={alternar} aoCriar={criarOpcao} />
        <CampoChips titulo="Contras" campo="cons" categoria={categoria} tipo={kind} custom={custom} selecionados={sel.cons} aoAlternar={alternar} aoCriar={criarOpcao} />
        <SecaoRecolhivel id="form-extras" titulo="Custos adicionais" contador={extras.length} className="pt-1">
          <CustosAdicionais extras={extras} aoMudar={setExtras} categoria={categoria} moeda={moeda as Currency} />
        </SecaoRecolhivel>
        <SecaoRecolhivel id="form-horarios" titulo="Horários" contador={Object.keys(horarios).length > 0 && temHorarios(horarios) ? Object.keys(horarios).length : 0} className="pt-1">
          <HorariosOrcamento categoria={categoria} tipo={kind} valor={horarios} aoMudar={setHorarios} viagem={viagem} />
        </SecaoRecolhivel>
        </div>

        <FormTextarea control={form.control} name="notes" label="Observações (opcional)" />
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Salvar</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}

function CampoChips({ titulo, campo, categoria, tipo, custom, selecionados, aoAlternar, aoCriar, padraoAberta }: {
  padraoAberta?: boolean
  titulo: string; campo: BudgetField; categoria: BudgetCategory; tipo: string; custom: Parameters<typeof opcoesDisponiveis>[3]
  selecionados: string[]; aoAlternar: (c: BudgetField, item: string, on: boolean) => void; aoCriar: (c: BudgetField, t: string) => void
}) {
  const [texto, setTexto] = useState('')
  const opcoes = opcoesDisponiveis(campo, categoria, tipo, custom)
  const todos = [...opcoes, ...selecionados.filter((s) => !opcoes.includes(s))]
  const id = `outro-${campo}`
  const criar = () => { aoCriar(campo, texto); setTexto('') }
  return (
    <SecaoRecolhivel id={`form-${campo}`} titulo={titulo} contador={selecionados.length} padraoAberta={padraoAberta} className="pt-1 first:pt-0">
    <div className="grid gap-2">
      <ul className="flex flex-wrap gap-1.5">
        {todos.map((o) => <li key={o}><Chip marcado={selecionados.includes(o)} aoMudar={(on) => aoAlternar(campo, o, on)}>{o}</Chip></li>)}
      </ul>
      <div className="flex gap-2">
        <Label htmlFor={id} className="sr-only">Adicionar outro em {titulo}</Label>
        <Input id={id} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Adicionar outro" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); criar() } }} />
        <Button type="button" variant="outline" onClick={criar} disabled={!texto.trim()}><Plus aria-hidden />Adicionar</Button>
      </div>
    </div>
    </SecaoRecolhivel>
  )
}
