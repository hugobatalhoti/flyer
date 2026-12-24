import { AcoesDoCard } from '@/components/AcoesDoCard'
import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, ChevronDown, ChevronsDownUp, ChevronsUpDown, CircleAlert, Clock, Hotel, Lightbulb, MapPin, MoreHorizontal, Pencil, Plus, Route, Trash2, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { FormInput, FormSelect, FormTextarea } from '@/components/FormFields'
import { IconButton } from '@/components/IconButton'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { EmptyState } from '@/components/States'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Form } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { geocodificarHospedagem, geocodificarItem } from '@/lib/data/geocodeRoteiro'
import { mudarRoteiro } from '@/lib/data/roteiroCustos'
import { budgets, itinerary, trips } from '@/lib/data/store'
import { formatarMoeda } from '@/lib/finance'
import { diasDoPeriodo, foraDoPeriodo, ideias, ordenarDia } from '@/lib/itinerary'
import { foraDoHorario, hospedagemDaViagem, linhaDoItem, opcoesDuracao, ordenarPorProximidade, textoDuracao, totalPlanejado, type Ponto } from '@/lib/roteiro'
import type { ItineraryItem, Trip } from '@/lib/types'

const diaLongo = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })
/** Remove, move ou edita e conta quanto a viagem mudou de preço. */
function mudar(tripId: string, mensagem: string, acao: () => void) {
  const d = mudarRoteiro(tripId, acao)
  toast.success(mensagem, d ? { description: `A meta da viagem ${d < 0 ? 'diminuiu' : 'aumentou'} ${formatarMoeda(Math.abs(d))} para o casal.` } : undefined)
}
const SEM_DIA = 'ideia'
const schema = z.object({
  title: z.string().trim().min(1, 'Dê um título.'), time: z.string(), place: z.string(), notes: z.string(), day: z.string(),
  opening_hours: z.string(), open_time: z.string(), close_time: z.string(), duration: z.string(), cost: z.string(),
})
type Valores = z.infer<typeof schema>

function ItemDialog({ aberto, aoMudar, tripId, dias, dia, item }: { aberto: boolean; aoMudar: (a: boolean) => void; tripId: string; dias: string[]; dia: string; item?: ItineraryItem }) {
  return (
    <ResponsiveDialog largo aberto={aberto} aoMudar={aoMudar} titulo={item ? 'Editar item do roteiro' : 'Novo item do roteiro'} descricao="Só o título é obrigatório; o resto é opcional.">
      {aberto && <ItemForm tripId={tripId} dias={dias} dia={dia} item={item} aoFechar={() => aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function ItemForm({ tripId, dias, dia, item, aoFechar }: { tripId: string; dias: string[]; dia: string; item?: ItineraryItem; aoFechar: () => void }) {
  const [aberto24, setAberto24] = useState(item?.open_24h ?? false)
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: item?.title ?? '', time: item?.time ?? '', place: item?.place ?? '', notes: item?.notes ?? '', day: item ? (item.day ?? SEM_DIA) : dia || SEM_DIA,
      opening_hours: item?.opening_hours ?? '', open_time: item?.open_time?.slice(0, 5) ?? '', close_time: item?.close_time?.slice(0, 5) ?? '', duration: item?.duration_min ? String(item.duration_min) : 'nenhuma',
      cost: item?.cost_info?.valor ? String(item.cost_info.valor * 2).replace('.', ',') : '',
    },
  })
  const opcoes = [...dias, ...(item?.day && !dias.includes(item.day) ? [item.day] : [])].map((d) => ({ valor: d, rotulo: diaLongo(d) }))
  function salvar(v: Valores) {
    const local = v.place.trim()
    const mudouLocal = local !== (item?.place ?? '')
    const dados = {
      trip_id: tripId, day: v.day === SEM_DIA ? null : v.day, title: v.title.trim(), time: v.time || null, place: local, notes: v.notes.trim(),
      place_name: local || null, ...(mudouLocal ? { place_lat: null, place_lng: null } : {}),
      opening_hours: v.opening_hours.trim(), open_24h: aberto24, open_time: aberto24 ? null : v.open_time || null, close_time: aberto24 ? null : v.close_time || null,
      duration_min: v.duration === 'nenhuma' ? null : Number(v.duration),
      cost_info: v.cost.trim() || item?.cost_info ? { ...item?.cost_info, valor: Math.max(0, (Number(v.cost.replace(',', '.')) || 0) / 2) } : null,
    }
    let id = item?.id
    mudar(tripId, item ? 'Item atualizado.' : 'Item adicionado ao roteiro.', () => {
      if (item) itinerary.update(item.id, dados)
      else id = itinerary.insert({ ...dados, place_lat: null, place_lng: null, sort_order: null, seed_key: null }).id
    })
    if (id && local && (mudouLocal || !item)) void geocodificarItem(id) // coordenadas em segundo plano, validadas dentro da cidade
    aoFechar()
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid min-w-0 gap-4" noValidate>
        <FormInput control={form.control} name="title" label="Título" placeholder="Ex.: Parque Barigui" autoFocus />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormSelect control={form.control} name="day" label="Dia" options={[...opcoes, { valor: SEM_DIA, rotulo: 'Sem dia (ideia)' }]} />
          <FormInput control={form.control} name="time" label="Horário (opcional)" type="time" />
        </div>
        <FormInput control={form.control} name="place" label="Local (opcional)" description="Achamos o ponto no mapa sozinhos, só dentro da cidade do destino." />
        <fieldset className="grid gap-3 rounded-lg ring-1 ring-border p-3">
          <legend className="px-1 text-sm font-medium">Funcionamento</legend>
          <div className="flex items-center gap-2"><Switch id="h24" checked={aberto24} onCheckedChange={setAberto24} /><Label htmlFor="h24" className="font-normal">Aberto 24 horas</Label></div>
          {!aberto24 && (
            <div className="grid items-start gap-3 sm:grid-cols-2">
              <FormInput control={form.control} name="open_time" label="Abre às" type="time" />
              <FormInput control={form.control} name="close_time" label="Fecha às" type="time" />
            </div>
          )}
          <FormInput control={form.control} name="opening_hours" label="Horário em texto (opcional)" placeholder="Ex.: terça a domingo" />
        </fieldset>
        <FormSelect control={form.control} name="duration" label="Duração estimada" options={[{ valor: 'nenhuma', rotulo: 'Não informada' }, ...opcoesDuracao.map((m) => ({ valor: String(m), rotulo: m === 90 ? '1 h 30' : m === 150 ? '2 h 30' : textoDuracao(m) }))]} />
        <FormInput control={form.control} name="cost" label="Custo para o casal (opcional)" inputMode="decimal" placeholder="Ex.: 120" description="Entra na meta da viagem." />
        <FormTextarea control={form.control} name="notes" label="Observações (opcional)" />
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Salvar</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}

/** "Mover para o dia": Select com os dias da viagem. */
function MoverDialog({ item, dias, aoFechar }: { item?: ItineraryItem; dias: string[]; aoFechar: () => void }) {
  const [dia, setDia] = useState('')
  return (
    <ResponsiveDialog aberto={!!item} aoMudar={(a) => !a && aoFechar()} titulo="Mover para o dia" descricao={item?.title}>
      <div className="grid gap-4 pt-1">
        <div className="grid gap-2">
          <Label htmlFor="mover-dia">Dia da viagem</Label>
          <Select value={dia} onValueChange={setDia}>
            <SelectTrigger id="mover-dia" className="w-full"><SelectValue placeholder="Escolha o dia" /></SelectTrigger>
            <SelectContent>{dias.map((d) => <SelectItem key={d} value={d}>{diaLongo(d)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="button" disabled={!dia} onClick={() => { if (item) mudar(item.trip_id, `“${item.title}” foi para ${diaLongo(dia)}.`, () => itinerary.update(item.id, { day: dia })); setDia(''); aoFechar() }}>Mover</Button>
        </RodapeForm>
      </div>
    </ResponsiveDialog>
  )
}

function Linha({ i, hospedagem, aoEditar, aoMover }: { i: ItineraryItem; hospedagem: Ponto | null; aoEditar: () => void; aoMover: () => void }) {
  const info = linhaDoItem(i, hospedagem)
  const fora = foraDoHorario(i)
  return (
    <li className="flex items-start gap-3 py-2">
      <span className="w-12 shrink-0 pt-1 text-sm font-medium tabular-nums">{i.time ?? ''}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">{i.title}{fora && <Badge variant="outline" className="gap-1 text-xs font-normal"><CircleAlert aria-hidden />Fora do horário</Badge>}</p>
        {i.place && <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4 shrink-0" aria-hidden /><span className="min-w-0 truncate">{i.place}</span></p>}
        {(info || !!i.cost_info?.valor) && <p className="text-xs text-muted-foreground">{[info, i.cost_info?.valor ? `${formatarMoeda(i.cost_info.valor * 2)} para o casal` : ''].filter(Boolean).join(' · ')}</p>}
        {i.notes && <p className="text-sm text-muted-foreground">{i.notes}</p>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><IconButton label={`Opções de ${i.title}`}><MoreHorizontal aria-hidden /></IconButton></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoEditar}><Pencil className="size-4" aria-hidden />Editar</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoMover}><CalendarDays className="size-4" aria-hidden />Mover para o dia</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDelete titulo={`Remover “${i.title}”?`} descricao="O item sai do roteiro e o custo dele sai da meta." aoConfirmar={() => mudar(i.trip_id, `“${i.title}” saiu do roteiro.`, () => itinerary.remove(i.id))}><IconButton label={`Remover ${i.title}`}><Trash2 aria-hidden /></IconButton></ConfirmDelete>
    </li>
  )
}

/** Hospedagem: ponto de partida do roteiro (nome e endereço num Popover). */
function HospedagemPopover({ viagem, nomePadrao }: { viagem: Trip; nomePadrao: string }) {
  const h = hospedagemDaViagem(viagem, nomePadrao)
  const [aberto, setAberto] = useState(false)
  const [nome, setNome] = useState(h.nome)
  const [endereco, setEndereco] = useState(h.endereco)
  const [situacao, setSituacao] = useState<'' | 'buscando' | 'ok' | 'nao'>('')
  async function salvar() {
    trips.update(viagem.id, { lodging_name: nome.trim() || null, lodging_address: endereco.trim() || null, lodging_lat: null, lodging_lng: null })
    setAberto(false)
    const consulta = endereco.trim() || nome.trim()
    if (!consulta) return
    setSituacao('buscando')
    const achou = await geocodificarHospedagem(viagem.id, consulta)
    setSituacao(achou ? 'ok' : 'nao')
    if (!achou) toast.info('Não encontrei a hospedagem dentro da cidade. Tente incluir a rua e o número.')
  }
  const rotulo = h.ponto ? 'Localizada no mapa' : situacao === 'buscando' ? 'Localizando…' : h.nome || h.endereco ? 'Ainda sem localização no mapa' : ''
  return (
    <Card>
      <CardContent className="grid gap-4 md:flex md:items-end md:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Hotel className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <p className="font-medium">Hospedagem <span className="font-normal text-muted-foreground">(ponto de partida)</span></p>
            <p className="truncate text-sm text-muted-foreground" title={`${h.nome} ${h.endereco}`}>{h.nome ? `${h.nome}${h.endereco ? ` · ${h.endereco}` : ''}` : 'Opcional: informe para ver as distâncias e ordenar por proximidade.'}</p>
            {rotulo && <p className="text-xs text-muted-foreground" aria-live="polite">{rotulo}</p>}
          </div>
        </div>
        <AcoesDoCard><Popover open={aberto} onOpenChange={(a) => { setAberto(a); if (a) { setNome(h.nome); setEndereco(h.endereco) } }}>
          <PopoverTrigger asChild><Button><Pencil aria-hidden />{h.nome ? 'Editar' : 'Informar'}</Button></PopoverTrigger>
          <PopoverContent align="end" className="grid w-80 max-w-[calc(100vw-2rem)] gap-3">
            <div className="grid gap-2"><Label htmlFor="hosp-nome">Nome</Label><Input id="hosp-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder={nomePadrao || 'Ex.: Hotel Centro'} /></div>
            <div className="grid gap-2"><Label htmlFor="hosp-end">Endereço</Label><Input id="hosp-end" value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro" /></div>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setAberto(false)}>Cancelar</Button><Button onClick={() => void salvar()}>Salvar</Button></div>
          </PopoverContent>
        </Popover></AcoesDoCard>
      </CardContent>
    </Card>
  )
}

/** Roteiro: um bloco por dia do período da viagem (nunca o calendário inteiro) e as ideias sem dia no fim. */
export function Roteiro({ viagem }: { viagem: Trip }) {
  const dias = diasDoPeriodo(viagem.start_date, viagem.end_date)
  const itens = itinerary.useRows().filter((i) => i.trip_id === viagem.id)
  const escolhida = budgets.useRows().find((b) => b.trip_id === viagem.id && b.category === 'hospedagem' && b.chosen)
  const hosp = hospedagemDaViagem(viagem, escolhida?.name)
  const fora = foraDoPeriodo(itens, dias)
  const soltas = ideias(itens)
  const [dialogo, setDialogo] = useState<{ dia: string; item?: ItineraryItem }>()
  const [mover, setMover] = useState<ItineraryItem>()
  // começa só com o primeiro dia aberto, para caber tudo na tela; a escolha vale enquanto a viagem está aberta
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(dias.slice(0, 1)))
  const todos = dias.length > 0 && dias.every((d) => abertos.has(d))

  function ordenar(d: string) {
    if (!hosp.ponto) return
    const ids = ordenarPorProximidade(itens.filter((i) => i.day === d), hosp.ponto)
    ids.forEach((id, n) => itinerary.update(id, { sort_order: n }))
    toast.success('Ordenei por proximidade da hospedagem (só itens sem horário).')
  }
  return (
    <div className="grid gap-4">
      <HospedagemPopover viagem={viagem} nomePadrao={escolhida?.name ?? ''} />
      {fora.length > 0 && (
        <Alert>
          <TriangleAlert className="size-4" aria-hidden />
          <AlertTitle>Fora do período ({fora.length})</AlertTitle>
          <AlertDescription className="grid gap-2">
            <p>Estes itens ficaram fora das datas atuais da viagem. Mova para um dia do período ou exclua.</p>
            <ul className="grid divide-y">
              {fora.sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '')).map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className="min-w-0 flex-1 text-foreground"><span className="font-medium">{i.title}</span> · {diaLongo(i.day!)}</span>
                  <Select onValueChange={(d) => mudar(i.trip_id, `“${i.title}” foi para ${diaLongo(d)}.`, () => itinerary.update(i.id, { day: d }))}>
                    <SelectTrigger className="w-44" aria-label={`Mover ${i.title} para`}><SelectValue placeholder="Mover para…" /></SelectTrigger>
                    <SelectContent>{dias.map((d) => <SelectItem key={d} value={d}>{diaLongo(d)}</SelectItem>)}</SelectContent>
                  </Select>
                  <ConfirmDelete titulo={`Excluir “${i.title}”?`} descricao="O item será apagado." aoConfirmar={() => mudar(i.trip_id, `“${i.title}” foi apagado.`, () => itinerary.remove(i.id))}><IconButton label={`Excluir ${i.title}`}><Trash2 aria-hidden /></IconButton></ConfirmDelete>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {dias.length === 0 ? <EmptyState icone={CalendarDays} titulo="Sem datas" texto="Defina o período da viagem para montar o roteiro." /> : (
        <div className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-medium">Dia a dia</h2>
            <Button variant="ghost" size="sm" className="-mr-3 min-h-11 md:min-h-8" onClick={() => setAbertos(new Set(todos ? [] : dias))}>{todos ? <ChevronsDownUp aria-hidden /> : <ChevronsUpDown aria-hidden />}{todos ? 'Recolher todos' : 'Expandir todos'}</Button>
          </div>
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {dias.map((d, n) => {
            const doDia = itens.filter((i) => i.day === d)
            const { comHorario, semHorario } = ordenarDia(doDia)
            const total = totalPlanejado(doDia)
            const linha = (i: ItineraryItem) => <Linha key={i.id} i={i} hospedagem={hosp.ponto} aoEditar={() => setDialogo({ dia: d, item: i })} aoMover={() => setMover(i)} />
            return (
              <Card key={d} className="gap-0 py-0">
                <Collapsible open={abertos.has(d)} onOpenChange={(a) => setAbertos((s) => { const n = new Set(s); if (a) n.add(d); else n.delete(d); return n })}>
                  <div className="flex items-center gap-1 pr-3 md:pr-4">
                    <CollapsibleTrigger className="group flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-xl px-6 py-3 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/50">
                      <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
                      <span className="min-w-0">
                        <span className="block font-semibold">Dia {n + 1}, {diaLongo(d)}</span>
                        <span className="block text-sm text-muted-foreground">{doDia.length === 0 ? 'Nada planejado' : `${doDia.length} ${doDia.length === 1 ? 'item' : 'itens'}${total ? `, ${total}` : ''}`}</span>
                      </span>
                    </CollapsibleTrigger>
                    <div className="flex shrink-0 items-center gap-1">
                      <IconButton label={`Adicionar ao dia ${n + 1}`} onClick={() => setDialogo({ dia: d })}><Plus className="size-5" aria-hidden /></IconButton>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><IconButton label={`Opções do dia ${n + 1}`}><MoreHorizontal className="size-5" aria-hidden /></IconButton></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="min-h-11 md:min-h-0" disabled={!hosp.ponto} onSelect={() => ordenar(d)}><Route className="size-4" aria-hidden />Ordenar por proximidade da hospedagem</DropdownMenuItem>
                          {!hosp.ponto && <p className="px-2 pb-2 text-xs text-muted-foreground">Informe a hospedagem e aguarde a localização.</p>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <CollapsibleContent>
                <CardContent className="border-t py-4">
                  {doDia.length === 0 ? <p className="text-sm text-muted-foreground">Nada planejado para este dia.</p> : (
                    <>
                      {comHorario.length > 0 && <ul className="divide-y" aria-label="Com horário">{comHorario.map(linha)}</ul>}
                      {semHorario.length > 0 && (
                        <section className={comHorario.length ? 'mt-3' : ''}>
                          <h3 className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground"><Clock className="size-4" aria-hidden />Sem horário definido</h3>
                          <ul className="divide-y">{semHorario.map(linha)}</ul>
                        </section>
                      )}
                    </>
                  )}
                </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            )
          })}
        </div>
        </div>
      )}
      <Accordion type="single" collapsible className="rounded-xl bg-card px-6 shadow-sm ring-1 ring-border">
        <AccordionItem value="ideias" className="border-b-0">
          <AccordionTrigger><span className="flex items-center gap-2"><Lightbulb className="size-4 text-muted-foreground" aria-hidden />Ideias (sem dia) <span className="font-normal text-muted-foreground">({soltas.length})</span></span></AccordionTrigger>
          <AccordionContent>
            <div className="grid gap-3">
              <p className="text-sm text-muted-foreground">Lugares ainda sem dia. Use “Mover para o dia” no menu de cada um quando decidirem.</p>
              {soltas.length > 0 && <ul className="divide-y">{soltas.map((i) => <Linha key={i.id} i={i} hospedagem={hosp.ponto} aoEditar={() => setDialogo({ dia: '', item: i })} aoMover={() => setMover(i)} />)}</ul>}
              <div><Button variant="outline" size="sm" onClick={() => setDialogo({ dia: '' })}><Plus aria-hidden />Adicionar ideia</Button></div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <ItemDialog aberto={!!dialogo} aoMudar={(a) => !a && setDialogo(undefined)} tripId={viagem.id} dias={dias} dia={dialogo?.dia ?? ''} item={dialogo?.item} />
      <MoverDialog item={mover} dias={dias} aoFechar={() => setMover(undefined)} />
    </div>
  )
}
