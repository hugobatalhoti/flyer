import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Combobox, type OpcaoCombo } from '@/components/Combobox'
import { Flag, listarPaises } from '@/components/Flag'
import { FormInput, FormSelect, FormTextarea } from '@/components/FormFields'
import { LugarCombobox } from '@/components/LugarCombobox'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { acharLugar } from '@/data/popularPlaces'
import { meses } from '@/lib/destinos'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { buscarFotoDoDestino } from '@/lib/data/fotos'
import { completarCoordenadas } from '@/lib/data/geocode'
import { destinations, removerDestino } from '@/lib/data/store'
import { formatarMoeda } from '@/lib/finance'
import { labels, type Destination, type DestinationStatus } from '@/lib/types'

/** Valores prontos do orçamento estimado (para os dois). */
export const valoresOrcamento = [500, 1000, 2000, 3000, 4000, 5000, 7000, 10000, 15000, 20000]
const QUALQUER = 'qualquer', OUTRO = 'outro'

const schema = z.object({
  place: z.string().trim().min(1, 'Informe o lugar.'),
  country_code: z.string().min(2, 'Escolha o país.'),
  state_code: z.string(), latitude: z.string(), longitude: z.string(),
  status: z.enum(['sonho', 'planejando', 'reservado', 'visitado']),
  ideal_season: z.string(),
  orcamento: z.string(),
  orcamento_outro: z.string(),
  notes: z.string(),
})
type Valores = z.infer<typeof schema>

export const opcoesStatusDestino = Object.entries(labels.destinationStatus).map(([valor, rotulo]) => ({ valor, rotulo }))

export function DestinoFormDialog({ aberto, aoMudar, destino, aoExcluir }: { aberto: boolean; aoMudar: (a: boolean) => void; destino?: Destination; aoExcluir?: () => void }) {
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo={destino ? 'Editar destino' : 'Novo destino'} descricao="Um lugar da lista de desejos de vocês.">
      {aberto && <Formulario destino={destino} aoFechar={() => aoMudar(false)} aoExcluir={aoExcluir} />}
    </ResponsiveDialog>
  )
}

function orcamentoInicial(v: number | null | undefined) {
  if (v == null) return { orcamento: QUALQUER, orcamento_outro: '' }
  return valoresOrcamento.includes(v) ? { orcamento: String(v), orcamento_outro: '' } : { orcamento: OUTRO, orcamento_outro: String(v).replace('.', ',') }
}

function Formulario({ destino, aoFechar, aoExcluir }: { destino?: Destination; aoFechar: () => void; aoExcluir?: () => void }) {
  const [paises, setPaises] = useState<OpcaoCombo[]>([])
  useEffect(() => { void listarPaises().then((l) => setPaises(l.map((p) => ({ valor: p.code, rotulo: p.nome, extra: <Flag code={p.code} /> })))) }, [])
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: {
      place: destino?.place ?? '', country_code: destino?.country_code ?? '', state_code: destino?.state_code ?? '',
      latitude: destino?.coords_ok && destino.latitude != null ? String(destino.latitude) : '', longitude: destino?.coords_ok && destino.longitude != null ? String(destino.longitude) : '',
      status: destino?.status ?? 'sonho', ideal_season: destino?.ideal_season || QUALQUER, ...orcamentoInicial(destino?.estimated_budget), notes: destino?.notes ?? '',
    },
  })
  const [pais, lugar, orc, epocaAtual] = form.watch(['country_code', 'place', 'orcamento', 'ideal_season'])
  const epocas = [{ valor: QUALQUER, rotulo: 'Qualquer época' }, ...meses.map((m) => ({ valor: m, rotulo: m[0].toUpperCase() + m.slice(1) })), ...(epocaAtual !== QUALQUER && !meses.includes(epocaAtual as never) ? [{ valor: epocaAtual, rotulo: epocaAtual }] : [])]
  const orcamentos = [{ valor: QUALQUER, rotulo: 'Sem estimativa' }, ...valoresOrcamento.map((v) => ({ valor: String(v), rotulo: formatarMoeda(v) })), { valor: OUTRO, rotulo: 'Outro valor' }]

  function salvar(v: Valores) {
    if (v.orcamento === OUTRO && !(numeroValido(v.orcamento_outro) && lerNumero(v.orcamento_outro) >= 0)) return form.setError('orcamento_outro', { message: 'Digite um valor em reais.' })
    const nome = v.place.trim()
    // Lugar escolhido da lista (ou digitado com o mesmo nome): usa as coordenadas prontas. Texto livre: busca automática em segundo plano.
    const pronto = acharLugar(v.country_code, nome)
    const lat = v.latitude !== '' ? Number(v.latitude) : pronto?.latitude ?? null, lon = v.longitude !== '' ? Number(v.longitude) : pronto?.longitude ?? null
    const uf = v.country_code === 'BR' ? (v.state_code || pronto?.state_code || null) : null
    const dados = {
      place: nome, country_code: v.country_code, state_code: uf,
      status: v.status as DestinationStatus, ideal_season: v.ideal_season === QUALQUER ? '' : v.ideal_season.trim(),
      estimated_budget: v.orcamento === QUALQUER ? null : v.orcamento === OUTRO ? lerNumero(v.orcamento_outro) : Number(v.orcamento), notes: v.notes.trim(),
    }
    // Salvar nunca espera pelas coordenadas nem pela foto: são buscadas depois, em segundo plano.
    const mudouLugar = !destino || destino.place !== dados.place || destino.country_code !== dados.country_code
    const coords = lat != null && lon != null ? { latitude: lat, longitude: lon, coords_ok: true } : { ...(mudouLugar ? { latitude: null, longitude: null } : {}), ...(mudouLugar ? { coords_ok: false } : {}) }
    let idFoto: string | null = null
    if (destino) {
      const refazFoto = mudouLugar && destino.cover_source !== 'upload' && destino.cover_source !== 'link'
      destinations.update(destino.id, {
        ...dados, ...coords,
        ...(dados.status !== destino.status ? { status_anterior: null } : {}), // escolha manual vence a automação
        ...(refazFoto ? { cover_url: null, cover_source: null, cover_attribution: null } : {}),
      })
      if (refazFoto || (!destino.cover_url && destino.cover_source !== 'nenhuma')) idFoto = destino.id
    } else {
      idFoto = destinations.insert({ latitude: null, longitude: null, coords_ok: false, ...dados, ...coords, status_anterior: null, cover_url: null, cover_source: null, cover_attribution: null }).id
    }
    aoFechar()
    if (!(coords as { coords_ok?: boolean }).coords_ok) void completarCoordenadas()
    if (idFoto) void buscarFotoDoDestino(idFoto)
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4" noValidate>
        <FormField control={form.control} name="country_code" render={({ field }) => (
          <FormItem>
            <FormLabel>País</FormLabel>
            <FormControl><Combobox valor={field.value} aoMudar={(c) => { if (c !== field.value) { form.setValue('place', ''); form.setValue('state_code', ''); form.setValue('latitude', ''); form.setValue('longitude', '') } field.onChange(c) }} opcoes={paises} placeholder="Escolha o país" busca="Buscar país…" /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="place" render={() => (
          <FormItem>
            <FormLabel>Lugar</FormLabel>
            <FormControl><LugarCombobox pais={pais} valor={lugar} desabilitado={!pais} aoEscolher={(l) => {
              form.setValue('place', l.name, { shouldValidate: true }); form.setValue('state_code', l.state_code ?? '')
              form.setValue('latitude', l.latitude != null ? String(l.latitude) : ''); form.setValue('longitude', l.longitude != null ? String(l.longitude) : '')
            }} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormSelect control={form.control} name="ideal_season" label="Época ideal" description="Melhor mês para ir" options={epocas} />
          <div className="grid gap-4">
            <FormSelect control={form.control} name="orcamento" label="Orçamento estimado" description="Valor para os dois" options={orcamentos} />
            {orc === OUTRO && <FormInput control={form.control} name="orcamento_outro" label="Outro valor (R$)" inputMode="decimal" />}
          </div>
        </div>
        <FormSelect control={form.control} name="status" label="Status" options={opcoesStatusDestino} />
        <FormTextarea control={form.control} name="notes" label="Notas (opcional)" />
        <RodapeForm className="justify-between">
          {destino ? (
            <ConfirmDelete titulo={`Excluir ${destino.place}?`} descricao="Os alertas de passagem deste destino também serão apagados." aoConfirmar={() => { removerDestino(destino.id); aoFechar(); aoExcluir?.() }}>
              <Button type="button" variant="outline">Excluir</Button>
            </ConfirmDelete>
          ) : <span />}
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
            <Button type="submit">Salvar</Button>
          </div>
        </RodapeForm>
      </form>
    </Form>
  )
}
