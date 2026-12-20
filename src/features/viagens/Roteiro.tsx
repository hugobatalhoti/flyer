import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, CircleAlert, Clock, Hotel, Lightbulb, MapPin, MoreHorizontal, Pencil, Plus, Route, Trash2, TriangleAlert } from 'lucide-react'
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Form } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { geocodificarHospedagem, geocodificarItem } from '@/lib/data/geocodeRoteiro'
import { budgets, itinerary, trips } from '@/lib/data/store'
import { diasDoPeriodo, foraDoPeriodo, ideias, ordenarDia } from '@/lib/itinerary'
import { foraDoHorario, hospedagemDaViagem, linhaDoItem, opcoesDuracao, ordenarPorProximidade, textoDuracao, totalPlanejado, type Ponto } from '@/lib/roteiro'
import type { ItineraryItem, Trip } from '@/lib/types'

const diaLongo = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
const SEM_DIA = 'ideia'
const schema = z.object({
  title: z.string().trim().min(1, 'Dê um título.'), time: z.string(), place: z.string(), notes: z.string(), day: z.string(),
  opening_hours: z.string(), open_time: z.string(), close_time: z.string(), duration: z.string(),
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
    }
    let id = item?.id
    if (item) itinerary.update(item.id, dados)
    else id = itinerary.insert({ ...dados, place_lat: null, place_lng: null, sort_order: null, seed_key: null }).id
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
        <fieldset className="grid gap-3 rounded-lg border p-3">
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
        <div className="grid gap-1.5">
          <Label htmlFor="mover-dia">Dia da viagem</Label>
          <Select value={dia} onValueChange={setDia}>
            <SelectTrigger id="mover-dia" className="w-full"><SelectValue placeholder="Escolha o dia" /></SelectTrigger>
            <SelectContent>{dias.map((d) => <SelectItem key={d} value={d}>{diaLongo(d)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="button" disabled={!dia} onClick={() => { if (item) { itinerary.update(item.id, { day: dia }); toast.success(`“${item.title}” foi para ${diaLongo(dia)}.`) } setDia(''); aoFechar() }}>Mover</Button>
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
      <span className="w-12 shrink-0 pt-0.5 text-sm font-medium tabular-nums">{i.time ?? ''}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">{i.title}{fora && <Badge variant="outline" className="gap-1 text-[11px] font-normal"><CircleAlert aria-hidden />Fora do horário</Badge>}</p>
        {i.place && <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="min-w-0 truncate">{i.place}</span></p>}
        {info && <p className="text-xs text-muted-foreground">{info}</p>}
        {i.notes && <p className="text-sm text-muted-foreground">{i.notes}</p>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><IconButton label={`Opções de ${i.title}`}><MoreHorizontal aria-hidden /></IconButton></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoEditar}><Pencil className="size-4" aria-hidden />Editar</DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 md:min-h-0" onSelect={aoMover}><CalendarDays className="size-4" aria-hidden />Mover para o dia</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDelete titulo={`Remover “${i.title}”?`} descricao="O item sai do roteiro." aoConfirmar={() => itinerary.remove(i.id)}><IconButton label={`Remover ${i.title}`}><Trash2 aria-hidden /></IconButton></ConfirmDelete>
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
      <CardContent className="flex flex-wrap items-center justify-start gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-start gap-3">
          <Hotel className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0">
            <p className="font-medium">Hospedagem <span className="font-normal text-muted-foreground">(ponto de partida)</span></p>
            <p className="truncate text-sm text-muted-foreground" title={`${h.nome} ${h.endereco}`}>{h.nome ? `${h.nome}${h.endereco ? ` · ${h.endereco}` : ''}` : 'Opcional: informe para ver as distâncias e ordenar por proximidade.'}</p>
            {rotulo && <p className="text-xs text-muted-foreground" aria-live="polite">{rotulo}</p>}
          </div>
        </div>
        <Popover open={aberto} onOpenChange={(a) => { setAberto(a); if (a) { setNome(h.nome); setEndereco(h.endereco) } }}>
          <PopoverTrigger asChild><Button variant="outline"><Pencil aria-hidden />{h.nome ? 'Editar' : 'Informar'}</Button></PopoverTrigger>
          <PopoverContent align="end" className="grid w-80 max-w-[calc(100vw-2rem)] gap-3">
            <div className="grid gap-1.5"><Label htmlFor="hosp-nome">Nome</Label><Input id="hosp-nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder={nomePadrao || 'Ex.: Hotel Centro'} /></div>
            <div className="grid gap-1.5"><Label htmlFor="hosp-end">Endereço</Label><Input id="hosp-end" value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro" /></div>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setAberto(false)}>Cancelar</Button><Button onClick={() => void salvar()}>Salvar</Button></div>
          </PopoverContent>
        </Popover>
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
                  <Select onValueChange={(d) => itinerary.update(i.id, { day: d })}>
                    <SelectTrigger className="w-44" aria-label={`Mover ${i.title} para`}><SelectValue placeholder="Mover para…" /></SelectTrigger>
                    <SelectContent>{dias.map((d) => <SelectItem key={d} value={d}>{diaLongo(d)}</SelectItem>)}</SelectContent>
                  </Select>
                  <ConfirmDelete titulo={`Excluir “${i.title}”?`} descricao="O item será apagado." aoConfirmar={() => itinerary.remove(i.id)}><IconButton label={`Excluir ${i.title}`}><Trash2 aria-hidden /></IconButton></ConfirmDelete>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      {dias.length === 0 ? <EmptyState icone={CalendarDays} titulo="Sem datas" texto="Defina o período da viagem para montar o roteiro." /> : (
        <div className="grid gap-4 xl:grid-cols-2">
          {dias.map((d, n) => {
            const doDia = itens.filter((i) => i.day === d)
            const { comHorario, semHorario } = ordenarDia(doDia)
            const total = totalPlanejado(doDia)
            const linha = (i: ItineraryItem) => <Linha key={i.id} i={i} hospedagem={hosp.ponto} aoEditar={() => setDialogo({ dia: d, item: i })} aoMover={() => setMover(i)} />
            return (
              <Card key={d}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base">Dia {n + 1} · {diaLongo(d)}</CardTitle>
                      {total && <p className="mt-0.5 text-sm text-muted-foreground">{total}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => setDialogo({ dia: d })}><Plus aria-hidden />Adicionar</Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><IconButton label={`Opções do dia ${n + 1}`}><MoreHorizontal aria-hidden /></IconButton></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem className="min-h-11 md:min-h-0" disabled={!hosp.ponto} onSelect={() => ordenar(d)}><Route className="size-4" aria-hidden />Ordenar por proximidade da hospedagem</DropdownMenuItem>
                          {!hosp.ponto && <p className="px-2 pb-1.5 text-xs text-muted-foreground">Informe a hospedagem e aguarde a localização.</p>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {doDia.length === 0 ? <p className="text-sm text-muted-foreground">Nada planejado para este dia.</p> : (
                    <>
                      {comHorario.length > 0 && <ul className="divide-y" aria-label="Com horário">{comHorario.map(linha)}</ul>}
                      {semHorario.length > 0 && (
                        <section className={comHorario.length ? 'mt-3' : ''}>
                          <h3 className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="size-3.5" aria-hidden />Sem horário definido</h3>
                          <ul className="divide-y">{semHorario.map(linha)}</ul>
                        </section>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
      <Accordion type="single" collapsible className="rounded-lg border px-4">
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
