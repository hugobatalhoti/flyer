import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, Eye, Loader2, Paperclip, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { FormDate, FormInput, FormSelect } from '@/components/FormFields'
import { IconButton } from '@/components/IconButton'
import { lerNumero, numeroValido } from '@/components/Money'
import { FolhaInferior } from '@/components/FolhaInferior'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { useDesktop } from '@/hooks/use-media-query'
import { usePeople } from '@/hooks/use-people'
import { avisoDeGasto } from '@/lib/avisos'
import { useAuth } from '@/lib/auth'
import { buscarCotacao } from '@/lib/cambio'
import { expenses, notificarParceiro, salvarComprovante, trips, urlComprovante } from '@/lib/data/store'
import { formatarMoeda, hojeISO } from '@/lib/finance'
import { viagemAtiva } from '@/lib/trips'
import { currencies, labels, type Category, type Currency, type Expense, type Person } from '@/lib/types'

const schema = z.object({
  amount: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Informe um valor maior que zero.'),
  category: z.string(),
  paid_by: z.string(),
  trip_id: z.string().min(1, 'Escolha a viagem.'),
  currency: z.string(),
  exchange_rate: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Informe a cotação.'),
  spent_on: z.string().min(1, 'Informe a data.'),
  description: z.string(),
  minha_parte: z.string().refine((v) => numeroValido(v) && lerNumero(v) >= 0 && lerNumero(v) <= 100, 'Use um valor entre 0 e 100.'),
})
type Valores = z.infer<typeof schema>

type Props = { aberto: boolean; aoMudar: (a: boolean) => void; tripId?: string; gasto?: Expense }

export function ExpenseFormDialog(props: Props) {
  const desktop = useDesktop()
  const titulo = props.gasto ? 'Editar gasto' : 'Registrar gasto'
  if (!desktop) {
    return (
      <FolhaInferior aberto={props.aberto} aoFechar={() => props.aoMudar(false)} titulo={titulo}
        esquerda={<Button type="button" variant="ghost" className="h-11" onClick={() => props.aoMudar(false)}>Cancelar</Button>}
        direita={<Button type="submit" form="form-gasto" variant="ghost" className="h-11 font-semibold">Salvar</Button>}>
        {props.aberto && <Formulario {...props} mobile aoFechar={() => props.aoMudar(false)} />}
      </FolhaInferior>
    )
  }
  return (
    <ResponsiveDialog aberto={props.aberto} aoMudar={props.aoMudar} titulo={props.gasto ? 'Editar gasto' : 'Registrar gasto'} descricao="O básico é valor, categoria e quem pagou. O resto é preenchido sozinho.">
      {props.aberto && <Formulario {...props} aoFechar={() => props.aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ tripId, gasto, aoFechar, mobile }: Props & { aoFechar: () => void; mobile?: boolean }) {
  const pessoas = usePeople()
  const { pessoa } = useAuth()
  const quemPagaPadrao: Person = pessoa === 'cecilia' ? 'cecilia' : 'hugo'
  const outro: Person = quemPagaPadrao === 'hugo' ? 'cecilia' : 'hugo'
  // "Minha parte" é sempre a de quem está logado; no banco continua guardada como parte do Hugo
  const minhaParteDe = (shareHugo: number) => (quemPagaPadrao === 'hugo' ? shareHugo : 100 - shareHugo)
  const todas = trips.useRows()
  const inicial = gasto?.trip_id ?? tripId ?? viagemAtiva(todas, hojeISO())?.id ?? ''
  const viagem0 = todas.find((t) => t.id === inicial)
  const [detalhes, setDetalhes] = useState(!!gasto)
  const [buscando, setBuscando] = useState(false)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      amount: gasto?.amount.toString() ?? '', category: gasto?.category ?? 'alimentacao', paid_by: gasto?.paid_by ?? quemPagaPadrao, trip_id: inicial,
      currency: gasto?.currency ?? viagem0?.currency ?? 'BRL', exchange_rate: gasto?.exchange_rate.toString() ?? '1',
      spent_on: gasto?.spent_on ?? hojeISO(), description: gasto?.description ?? '', minha_parte: String(gasto ? minhaParteDe(gasto.share_hugo) : 50),
    },
  })
  const moeda = form.watch('currency') as Currency

  async function cotar(m: Currency) {
    if (m === 'BRL') return form.setValue('exchange_rate', '1')
    setBuscando(true)
    try {
      form.setValue('exchange_rate', String(Number((await buscarCotacao(m)).toPrecision(6))), { shouldValidate: true })
    } catch {
      toast.error('Não consegui buscar a cotação. Digite o valor manualmente.')
      setDetalhes(true)
    } finally {
      setBuscando(false)
    }
  }
  // Moeda da viagem estrangeira: busca a cotação já na abertura do formulário novo
  useEffect(() => {
    if (!gasto && viagem0 && viagem0.currency !== 'BRL') void cotar(viagem0.currency)
    // eslint-disable-next-line
  }, [])

  async function salvar(v: Valores) {
    const dados = {
      trip_id: v.trip_id, amount: lerNumero(v.amount), currency: v.currency as Currency, exchange_rate: lerNumero(v.exchange_rate), category: v.category as Category,
      spent_on: v.spent_on, description: v.description.trim(), paid_by: v.paid_by as Person, share_hugo: quemPagaPadrao === 'hugo' ? lerNumero(v.minha_parte) : 100 - lerNumero(v.minha_parte), receipt_path: gasto?.receipt_path ?? null,
    }
    const id = gasto ? gasto.id : expenses.insert(dados).id
    if (gasto) expenses.update(gasto.id, dados)
    if (arquivo) {
      const caminho = await salvarComprovante(v.trip_id, id, arquivo)
      expenses.update(id, { receipt_path: caminho })
    }
    toast.success(`Gasto de ${formatarMoeda(dados.amount, dados.currency)} ${gasto ? 'atualizado' : 'registrado'}.`)
    if (!gasto) notificarParceiro('gasto', (quem, para) => avisoDeGasto(quem, {
      oQue: dados.description || labels.category[dados.category], valor: dados.amount, moeda: dados.currency, viagem: todas.find((t) => t.id === dados.trip_id)?.name ?? '',
      suaParte: dados.amount * (para === 'hugo' ? dados.share_hugo : 100 - dados.share_hugo) / 100, vocePagou: dados.paid_by === para,
    }), `/viagens/${dados.trip_id}?aba=gastos`)
    aoFechar()
  }

  async function verComprovante() {
    const url = gasto?.receipt_path ? await urlComprovante(gasto.receipt_path) : null
    if (url) window.open(url, '_blank', 'noopener')
    else toast.error('Não consegui abrir o comprovante agora.')
  }

  if (todas.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">Gastos ficam dentro de uma viagem. Crie a primeira em <strong>Viagens</strong> e volte aqui.</p>
  }

  return (
    <Form {...form}>
      <form id={mobile ? 'form-gasto' : undefined} onSubmit={form.handleSubmit(salvar)} className="grid gap-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={form.control} name="amount" label={`Valor (${moeda})`} inputMode="decimal" autoFocus />
          <FormInput control={form.control} name="description" label="Descrição" placeholder="Ex.: jantar no centro" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormSelect control={form.control} name="category" label="Categoria" options={Object.entries(labels.category).map(([valor, rotulo]) => ({ valor, rotulo }))} />
          <FormSelect control={form.control} name="paid_by" label="Quem pagou" options={[{ valor: 'hugo', rotulo: pessoas.hugo }, { valor: 'cecilia', rotulo: pessoas.cecilia }]} />
        </div>

        <Collapsible open={detalhes} onOpenChange={setDetalhes}>
          <CollapsibleTrigger asChild>
            <Button type="button" variant="ghost" className="-ml-3"><ChevronDown className={`transition-transform ${detalhes ? 'rotate-180' : ''}`} aria-hidden />{detalhes ? 'Menos detalhes' : 'Mais detalhes'}</Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="-mx-1 px-1">
            <div className="mt-3 grid gap-4 pb-1">
              {!tripId && !gasto && (
                <FormSelect control={form.control} name="trip_id" label="Viagem" options={todas.map((t) => ({ valor: t.id, rotulo: t.name }))}
                  aoMudar={(id) => { const t = todas.find((x) => x.id === id); if (t) { form.setValue('currency', t.currency); void cotar(t.currency) } }} />
              )}
              {/* Duas colunas com rótulo acima de todos os campos; textos de ajuda ficam fora da grade, para as alturas não divergirem */}
              <div className="grid items-start gap-4 sm:grid-cols-2">
                <FormDate control={form.control} name="spent_on" label="Data" />
                <FormSelect control={form.control} name="currency" label="Moeda" options={currencies.map((c) => ({ valor: c, rotulo: c }))} aoMudar={(c) => void cotar(c as Currency)} />
                <FormInput control={form.control} name="minha_parte" label="Minha parte (%)" inputMode="numeric" />
                {moeda !== 'BRL' && (
                  <div className="grid gap-2">
                    <Label htmlFor="cotacao">{`Cotação (1 ${moeda} = R$)`}</Label>
                    <div className="flex items-center gap-2">
                      <FormField control={form.control} name="exchange_rate" render={({ field }) => (<FormItem className="flex-1"><FormControl><Input id="cotacao" inputMode="decimal" {...field} /></FormControl></FormItem>)} />
                      <IconButton label="Buscar a cotação de novo" variant="outline" disabled={buscando} onClick={() => void cotar(moeda)}>
                        {buscando ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}
                      </IconButton>
                    </div>
                  </div>
                )}
              </div>
              <p className="-mt-2 text-sm text-muted-foreground">{`Por padrão o gasto é dividido meio a meio (50). Quem pagou adianta o valor todo e ${pessoas[outro]} fica devendo a parte que lhe cabe no Acerto de contas. Use 100 se o gasto for só seu.`}{moeda !== 'BRL' && ' A cotação é buscada sozinha e pode ser ajustada.'}</p>
              {form.formState.errors.exchange_rate && <p className="text-sm text-destructive">{String(form.formState.errors.exchange_rate.message)}</p>}
              <FormItem>
              <FormLabel>Foto do comprovante</FormLabel>
              <div className="flex items-center gap-2">
                <FormControl><Input type="file" accept="image/*" capture="environment" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} /></FormControl>
                {gasto?.receipt_path && <IconButton label="Ver comprovante atual" variant="outline" onClick={verComprovante}><Eye aria-hidden /></IconButton>}
              </div>
              <FormDescription className="flex items-start gap-1.5"><Paperclip className="size-3.5" aria-hidden />Opcional. Fica guardada com segurança e sobe quando houver internet.</FormDescription>
            </FormItem>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {mobile ? (gasto && (
          <ConfirmDelete titulo="Excluir este gasto?" descricao="Esta ação não pode ser desfeita." aoConfirmar={() => { expenses.remove(gasto.id); aoFechar() }}>
            <Button type="button" variant="outline" className="h-11 w-full">Excluir gasto</Button>
          </ConfirmDelete>
        )) : (
          <RodapeForm className="justify-between">
            {gasto ? (
              <ConfirmDelete titulo="Excluir este gasto?" descricao="Esta ação não pode ser desfeita." aoConfirmar={() => { expenses.remove(gasto.id); aoFechar() }}>
                <Button type="button" variant="outline">Excluir</Button>
              </ConfirmDelete>
            ) : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting && <Loader2 className="animate-spin" aria-hidden />}Salvar</Button>
            </div>
          </RodapeForm>
        )}
      </form>
    </Form>
  )
}
