import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Combobox } from '@/components/Combobox'
import { FormInput, FormPeriodo, FormSelect } from '@/components/FormFields'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Segmentado } from '@/components/Segmentado'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { AEROPORTOS, aeroportosPerto, costumaTerEscala, ORIGENS, rotuloAeroporto } from '@/lib/catalogos/aeroportos'
import { guiaDoDestino } from '@/lib/catalogos/guias'
import { trips, watches } from '@/lib/data/store'
import { periodoCompacto, somarDias } from '@/lib/datas'
import { hojeISO } from '@/lib/finance'
import { idaSugerida, mesDaEpoca, montarBase } from '@/lib/simulacao'
import type { Destination } from '@/lib/types'

const schema = z.object({
  origin: z.string().min(1, 'Escolha de onde vocês saem.'),
  destination_code: z.string().min(1, 'Escolha o aeroporto de chegada.'),
  start_date: z.string().min(1, 'Escolha as datas de ida e volta.'),
  end_date: z.string(),
  escalas: z.enum(['todas', '1', '0']),
  quando: z.enum(['auto', 'valor']),
  target_price: z.string(),
}).superRefine((v, c) => {
  if (v.destination_code && v.origin.split(',').some((o) => v.destination_code.split(',').includes(o))) c.addIssue({ code: 'custom', path: ['destination_code'], message: 'A chegada precisa ser diferente da saída.' })
  if (v.start_date && v.end_date <= v.start_date) c.addIssue({ code: 'custom', path: ['start_date'], message: 'Escolha a ida e a volta em dias diferentes.' })
  if (v.start_date && v.start_date <= hojeISO()) c.addIssue({ code: 'custom', path: ['start_date'], message: 'A ida precisa ser a partir de amanhã.' })
  if (v.quando === 'valor' && !(numeroValido(v.target_price) && lerNumero(v.target_price) > 0)) c.addIssue({ code: 'custom', path: ['target_price'], message: 'Informe o valor para o casal.' })
})
type Valores = z.infer<typeof schema>

export function AlertaFormDialog({ aberto, aoMudar, destino }: { aberto: boolean; aoMudar: (a: boolean) => void; destino: Destination }) {
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo="Novo alerta de passagem" descricao={`Já preenchemos o mais provável para ${destino.place}. Confiram e criem.`}>
      {aberto && <Formulario destino={destino} aoFechar={() => aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ destino, aoFechar }: { destino: Destination; aoFechar: () => void }) {
  const chegadas = useMemo(() => aeroportosPerto(destino.latitude != null && destino.longitude != null ? { lat: destino.latitude, lng: destino.longitude } : null), [destino.latitude, destino.longitude])
  const form = useForm<Valores>({
    resolver: zodResolver(schema),
    defaultValues: (() => {
      const hoje = hojeISO(), guia = guiaDoDestino(destino)
      // datas da viagem já marcada para este destino; sem viagem, as mesmas da simulação
      const viagem = trips.all().filter((t) => t.destination_id === destino.id && t.start_date > hoje).sort((a, b) => a.start_date.localeCompare(b.start_date))[0]
      const ida = viagem?.start_date ?? idaSugerida(hoje, mesDaEpoca(destino.ideal_season) ?? guia?.mesSugerido)
      const referencia = destino.latitude != null && destino.longitude != null ? montarBase({ latitude: destino.latitude, longitude: destino.longitude, country_code: destino.country_code }, guia).meios.aviao?.referencia : undefined
      return {
        origin: ORIGENS[0].codigo, destination_code: guia?.aeroporto ?? (destino.latitude != null ? chegadas[0].codigo : ''),
        start_date: ida, end_date: viagem?.end_date ?? somarDias(ida, guia?.noites ?? 3), escalas: 'todas' as const, quando: 'auto' as const,
        target_price: referencia ? String(Math.round(referencia * 2)) : '',
      }
    })(),
  })
  const [origem, chegada, escalas, quando] = form.watch(['origin', 'destination_code', 'escalas', 'quando'])
  const comEscala = costumaTerEscala(origem, chegada)

  function salvar(v: Valores) {
    watches.insert({
      destination_id: destino.id, label: `${destino.place}, ${periodoCompacto(v.start_date, v.end_date)}`, origin: v.origin, destination_code: v.destination_code,
      window_start: v.start_date, window_end: v.end_date, max_stops: v.escalas === 'todas' ? null : Number(v.escalas), target_price: v.quando === 'valor' ? lerNumero(v.target_price) / 2 : 0,
    })
    toast.success('Alerta de passagem criado.')
    aoFechar()
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-5" noValidate>
        <FormSelect control={form.control} name="origin" label="Saindo de" options={ORIGENS.map((x) => ({ valor: x.codigo, rotulo: rotuloAeroporto(x) }))} />
        <FormField control={form.control} name="destination_code" render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="alerta-chegada">Chegando em</FormLabel>
            <FormControl><Combobox id="alerta-chegada" valor={field.value} aoMudar={field.onChange} placeholder="Escolha o aeroporto" busca="Buscar cidade ou aeroporto" opcoes={(chegadas.length ? chegadas : AEROPORTOS).map((x) => ({ valor: x.codigo, rotulo: rotuloAeroporto(x) }))} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormPeriodo form={form} label="Ida e volta" />
        <div className="grid gap-2">
          <p className="text-sm font-medium">Escalas</p>
          <Segmentado className="w-full" rotulo="Escalas" valor={escalas} aoMudar={(v) => form.setValue('escalas', v)} opcoes={[{ valor: 'todas', rotulo: 'Até 2' }, { valor: '1', rotulo: 'Até 1' }, { valor: '0', rotulo: 'Só direto' }]} />
          {comEscala && <p className="text-sm text-muted-foreground">{escalas === '0' ? 'Nesse trajeto é difícil haver voo direto: o alerta pode não encontrar nada.' : 'Nesse trajeto normalmente há pelo menos uma escala.'}</p>}
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-medium">Quando avisar</p>
          <Segmentado className="w-full" rotulo="Quando avisar" valor={quando} aoMudar={(v) => form.setValue('quando', v)} opcoes={[{ valor: 'auto', rotulo: 'Bem abaixo do normal' }, { valor: 'valor', rotulo: 'Abaixo de um valor' }]} />
          <p className="text-sm text-muted-foreground">{quando === 'auto' ? 'O app aprende o preço normal e só avisa quando uma boa opção ficar pelo menos 15% abaixo dele.' : 'Avisa quando uma boa opção chegar nesse valor ou ficar bem abaixo do normal.'}</p>
        </div>
        {quando === 'valor' && <FormInput control={form.control} name="target_price" label="Valor para o casal, ida e volta (R$)" inputMode="decimal" />}
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Criar alerta</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}
