import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, type FieldValues, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Combobox } from '@/components/Combobox'
import { FormInput, FormPeriodo, FormSelect } from '@/components/FormFields'
import { LocationFields, localSchema } from '@/components/LocationFields'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Form, FormItem, FormLabel } from '@/components/ui/form'
import { useDefaultCurrency } from '@/hooks/use-settings'
import { avisoDeViagemAlterada, avisoDeViagemNova } from '@/lib/avisos'
import { completarCoordenadas } from '@/lib/data/geocode'
import { Flag, nomePais } from '@/components/Flag'
import { destinosDisponiveis, rotuloLugar } from '@/lib/destinos'
import { sincronizarStatusDestinos } from '@/lib/data/statusDestinos'
import { destinations, garantirVinculos, itinerary, notificarParceiro, trips } from '@/lib/data/store'
import { diasDoPeriodo, foraDoPeriodo } from '@/lib/itinerary'
import { currencies, labels, type Currency, type Trip, type TripStatus } from '@/lib/types'
import { CapaDaViagem } from './CapaDaViagem'
import { ExcluirViagem } from './ExcluirViagem'

const schema = z.object({
  ...localSchema,
  name: z.string().trim().min(1, 'Dê um nome à viagem.'),
  destination_id: z.string(),
  start_date: z.string().min(1, 'Escolha o período da viagem.'),
  end_date: z.string(),
  approx_total: z.string().refine((v) => v === '' || numeroValido(v), 'Digite um valor em reais.'),
  currency: z.string(),
  status: z.string(),
}).refine((v) => !v.start_date || !v.end_date || v.end_date >= v.start_date, { path: ['end_date'], message: 'O fim não pode ser antes do início.' })
type Valores = z.infer<typeof schema>

/** modo "passada": cadastro retroativo, só com lugar, país, período e gasto total aproximado. */
type Props = { aberto: boolean; aoMudar: (a: boolean) => void; trip?: Trip; modo?: 'normal' | 'passada'; destinoId?: string; aoExcluir?: () => void }

export function TripFormDialog(props: Props) {
  const passada = props.modo === 'passada'
  return (
    <ResponsiveDialog aberto={props.aberto} aoMudar={props.aoMudar} titulo={props.trip ? 'Editar viagem' : passada ? 'Adicionar viagem passada' : 'Nova viagem'}
      descricao={passada ? 'Só o essencial: lugar, país, período e quanto gastaram, mais ou menos.' : 'Uma viagem reúne os gastos, o orçamento, o roteiro e a meta.'}>
      {props.aberto && <Formulario {...props} aoFechar={() => props.aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ trip, modo, destinoId, aoFechar, aoExcluir }: Props & { aoFechar: () => void }) {
  const todosDests = destinations.useRows()
  // só destinos ainda não visitados (o da viagem em edição entra sempre)
  const dests = destinosDisponiveis(todosDests, trip?.destination_id ?? destinoId)
  const moedaPadrao = useDefaultCurrency()
  const passada = modo === 'passada' || (!!trip && trip.status === 'concluida' && trip.approx_total != null)
  const d0 = dests.find((d) => d.id === (trip?.destination_id ?? destinoId))
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      place: trip?.place ?? d0?.place ?? '', country_code: trip?.country_code ?? d0?.country_code ?? '',
      name: trip?.name ?? (d0 ? d0.place : ''), destination_id: trip?.destination_id ?? d0?.id ?? 'nenhum',
      start_date: trip?.start_date ?? '', end_date: trip?.end_date ?? '', approx_total: trip?.approx_total?.toString() ?? '',
      currency: trip?.currency ?? moedaPadrao, status: trip?.status ?? (passada ? 'concluida' : 'planejando'),
    },
  })

  function escolherDestino(id: string) {
    const d = dests.find((x) => x.id === id)
    form.setValue('destination_id', id)
    if (!d) return
    form.setValue('place', d.place); form.setValue('country_code', d.country_code)
    if (!form.getValues('name')) form.setValue('name', d.place)
  }

  function salvar(v: Valores) {
    const destino = v.destination_id === 'nenhum' ? undefined : dests.find((d) => d.id === v.destination_id)
    const mudouLugar = !trip || trip.place !== v.place.trim() || trip.country_code !== v.country_code
    // Coordenadas: vêm do destino, quando ele já tem; senão são buscadas depois, em segundo plano.
    const coords = destino?.coords_ok && (!trip || mudouLugar || trip.destination_id !== destino.id)
      ? { latitude: destino.latitude, longitude: destino.longitude, coords_ok: true }
      : mudouLugar ? { latitude: trip?.latitude ?? null, longitude: trip?.longitude ?? null, coords_ok: false } : {}
    const dados = {
      name: v.name.trim(), destination_id: destino?.id ?? null, place: v.place.trim(), country_code: v.country_code,
      start_date: v.start_date, end_date: v.end_date || v.start_date, currency: v.currency as Currency,
      status: (passada ? 'concluida' : v.status) as TripStatus, approx_total: passada && v.approx_total !== '' ? lerNumero(v.approx_total) : null,
    }
    if (trip) {
      trips.update(trip.id, { ...dados, ...coords })
      const fora = foraDoPeriodo(itinerary.all().filter((i) => i.trip_id === trip.id), diasDoPeriodo(dados.start_date, dados.end_date))
      if (fora.length) toast.warning(`${fora.length} ${fora.length === 1 ? 'item do roteiro ficou' : 'itens do roteiro ficaram'} fora do novo período. Veja “Fora do período” no Roteiro.`, { duration: 8000 })
      notificarParceiro('viagem', (quem) => avisoDeViagemAlterada(quem, { nome: dados.name, inicio: dados.start_date, fim: dados.end_date, mudouData: dados.start_date !== trip.start_date || dados.end_date !== trip.end_date }), `/viagens/${trip.id}`)
    } else {
      const nova = trips.insert({ ...dados, budget: 0, latitude: null, longitude: null, coords_ok: false, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null, ...coords })
      notificarParceiro('viagem', (quem) => avisoDeViagemNova(quem, { nome: dados.name, inicio: dados.start_date, fim: dados.end_date }), `/viagens/${nova.id}`)
    }
    garantirVinculos() // viagem sem destino escolhido: liga ao destino de mesmo nome (ou cria), para a capa vir sempre de Destinos
    // O status do destino (planejando / visitado) é automático: veja sincronizarStatusDestinos
    sincronizarStatusDestinos()
    aoFechar()
    void completarCoordenadas()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4" noValidate>
        {!passada && dests.length > 0 && (
          <FormItem>
            <FormLabel>Destino da lista de desejos (opcional)</FormLabel>
            <Combobox valor={form.watch('destination_id')} aoMudar={escolherDestino} placeholder="Sem destino da lista" busca="Buscar destino…"
              opcoes={dests.map((d) => ({ valor: d.id, rotulo: `${rotuloLugar(d)} · ${nomePais(d.country_code)}`, extra: <Flag code={d.country_code} className="h-4 w-6" /> }))} />
          </FormItem>
        )}
        {trip && <CapaDaViagem trip={trip} />}
        <FormInput control={form.control} name="name" label="Nome da viagem" placeholder="Ex.: Chile 2027" />
        <LocationFields form={form as unknown as UseFormReturn<FieldValues>} />
        <FormPeriodo form={form} />
        {passada ? (
          <FormInput control={form.control} name="approx_total" label="Gasto total aproximado (R$)" inputMode="decimal" description="Pode ser uma estimativa. Se registrarem gastos depois, eles passam a valer." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect control={form.control} name="currency" label="Moeda dos gastos" options={currencies.map((c) => ({ valor: c, rotulo: c }))} />
            <FormSelect control={form.control} name="status" label="Status" options={Object.entries(labels.tripStatus).map(([valor, rotulo]) => ({ valor, rotulo }))} />
          </div>
        )}
                <RodapeForm className="justify-between">
          {trip ? <ExcluirViagem trip={trip} aoExcluir={() => { aoFechar(); aoExcluir?.() }} /> : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
            <Button type="submit">Salvar</Button>
          </div>
        </RodapeForm>
      </form>
    </Form>
  )
}
