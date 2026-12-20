import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FormDate, FormInput } from '@/components/FormFields'
import { lerNumero, numeroValido } from '@/components/Money'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { watches } from '@/lib/data/store'

const iata = (msg: string) => z.string().trim().regex(/^[A-Za-z]{3}$/, msg)
const schema = z.object({
  label: z.string(),
  origin: iata('Use o código de 3 letras do aeroporto (ex.: MGF).'),
  destination_code: iata('Use o código de 3 letras do aeroporto (ex.: SCL).'),
  window_start: z.string().min(1, 'Informe o início da janela.'),
  window_end: z.string().min(1, 'Informe o fim da janela.'),
  target_price: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Informe o preço-alvo por pessoa.'),
}).refine((v) => !v.window_start || !v.window_end || v.window_end >= v.window_start, { path: ['window_end'], message: 'O fim não pode ser antes do início.' })
type Valores = z.infer<typeof schema>

export function AlertaFormDialog({ aberto, aoMudar, destinationId }: { aberto: boolean; aoMudar: (a: boolean) => void; destinationId: string }) {
  return (
    <ResponsiveDialog aberto={aberto} aoMudar={aoMudar} titulo="Novo alerta de passagem" descricao="Vocês registram os preços que encontrarem; o app avisa quando bater a meta.">
      {aberto && <Formulario destinationId={destinationId} aoFechar={() => aoMudar(false)} />}
    </ResponsiveDialog>
  )
}

function Formulario({ destinationId, aoFechar }: { destinationId: string; aoFechar: () => void }) {
  const form = useForm<Valores>({ resolver: zodResolver(schema), defaultValues: { label: '', origin: '', destination_code: '', window_start: '', window_end: '', target_price: '' } })
  function salvar(v: Valores) {
    const origin = v.origin.toUpperCase()
    const destination_code = v.destination_code.toUpperCase()
    watches.insert({ destination_id: destinationId, label: v.label.trim() || `${origin} → ${destination_code}`, origin, destination_code, window_start: v.window_start, window_end: v.window_end, target_price: lerNumero(v.target_price) })
    aoFechar()
  }
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(salvar)} className="grid gap-4" noValidate>
        <FormInput control={form.control} name="label" label="Nome (opcional)" placeholder="Ex.: Saindo de Maringá" />
        <div className="grid grid-cols-2 gap-4">
          <FormInput control={form.control} name="origin" label="Origem" maxLength={3} placeholder="MGF" className="uppercase" description="MGF Maringá, IGU Foz, CWB Curitiba" />
          <FormInput control={form.control} name="destination_code" label="Destino" maxLength={3} placeholder="SCL" className="uppercase" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormDate control={form.control} name="window_start" label="Janela: a partir de" />
          <FormDate control={form.control} name="window_end" label="Janela: até" />
        </div>
        <FormInput control={form.control} name="target_price" label="Preço-alvo por pessoa (R$)" inputMode="decimal" />
        <RodapeForm>
          <Button type="button" variant="ghost" onClick={aoFechar}>Cancelar</Button>
          <Button type="submit">Criar alerta</Button>
        </RodapeForm>
      </form>
    </Form>
  )
}
