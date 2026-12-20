import { BellRing, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { FormDate, FormInput } from '@/components/FormFields'
import { IconButton } from '@/components/IconButton'
import { lerNumero, numeroValido } from '@/components/Money'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Form } from '@/components/ui/form'
import { priceLogs, removerAlerta } from '@/lib/data/store'
import { formatarData, formatarMoeda, hojeISO } from '@/lib/finance'
import { linkGoogleVoos, metaAtingida } from '@/lib/prices'
import type { PriceLog, PriceWatch } from '@/lib/types'

const schema = z.object({ price: z.string().refine((v) => numeroValido(v) && lerNumero(v) > 0, 'Informe o preço observado.'), airline: z.string(), observed_on: z.string().min(1, 'Informe a data.') })
type Valores = z.infer<typeof schema>

export function AlertaCard({ alerta: a, historico }: { alerta: PriceWatch; historico: PriceLog[] }) {
  const atingida = metaAtingida(historico, a.target_price)
  const ultimo = historico.at(-1)
  const menor = historico.length ? Math.min(...historico.map((p) => p.price)) : null
  const [editando, setEditando] = useState(false)
  const form = useForm<Valores>({ resolver: zodResolver(schema), defaultValues: { price: '', airline: '', observed_on: hojeISO() } })

  function registrar(v: Valores) {
    const price = lerNumero(v.price)
    priceLogs.insert({ watch_id: a.id, price, airline: v.airline.trim(), observed_on: v.observed_on })
    form.reset({ price: '', airline: v.airline, observed_on: hojeISO() })
    if (price <= a.target_price) toast.success(`Meta atingida! ${formatarMoeda(price)} está dentro dos ${formatarMoeda(a.target_price)}.`)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{a.label}</CardTitle>
              {atingida && <Badge variant="outline" className="border-foreground"><BellRing aria-hidden />Meta atingida</Badge>}
            </div>
            <CardDescription>{a.origin} → {a.destination_code} · {formatarData(a.window_start)} a {formatarData(a.window_end)} · meta {formatarMoeda(a.target_price)} por pessoa</CardDescription>
          </div>
          <ConfirmDelete titulo="Excluir este alerta?" descricao="O histórico de preços dele também será apagado." aoConfirmar={() => removerAlerta(a.id)}>
            <IconButton label="Excluir alerta"><Trash2 aria-hidden /></IconButton>
          </ConfirmDelete>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        {historico.length >= 2 && (
          <ChartContainer config={{ price: { label: 'Preço', color: 'var(--chart-1)' } }} className="aspect-auto h-44 w-full">
            <LineChart data={historico.map((p) => ({ data: formatarData(p.observed_on).slice(0, 5), price: p.price }))} margin={{ left: 8, right: 16, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="data" tickLine={false} axisLine={false} />
              <YAxis width={60} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={(v) => `R$${v}`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ReferenceLine y={a.target_price} stroke="var(--chart-3)" strokeDasharray="6 4" label={{ value: 'Meta', position: 'insideTopLeft', fill: 'var(--foreground)', fontSize: 12 }} />
              <Line dataKey="price" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--chart-1)' }} />
            </LineChart>
          </ChartContainer>
        )}
        {ultimo ? (
          <p className="text-sm text-muted-foreground">Último: <strong className="text-foreground">{formatarMoeda(ultimo.price)}</strong>{ultimo.airline && ` (${ultimo.airline})`} em {formatarData(ultimo.observed_on)} · menor já visto: {formatarMoeda(menor!)}</p>
        ) : <p className="text-sm text-muted-foreground">Nenhum preço registrado ainda.</p>}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(registrar)} className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]" noValidate>
            <FormInput control={form.control} name="price" label="Preço (R$)" inputMode="decimal" />
            <FormInput control={form.control} name="airline" label="Companhia" />
            <FormDate control={form.control} name="observed_on" label="Data" />
            <Button type="submit" variant="secondary" className="sm:mt-[1.375rem]"><Plus aria-hidden />Registrar</Button>
          </form>
        </Form>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><a href={linkGoogleVoos(a)} target="_blank" rel="noreferrer"><ExternalLink aria-hidden />Buscar no Google Voos</a></Button>
          {historico.length > 0 && <Button variant="ghost" onClick={() => setEditando((x) => !x)}>{editando ? 'Ocultar histórico' : 'Ver histórico'}</Button>}
        </div>
        {editando && (
          <ul className="grid divide-y rounded-md border text-sm">
            {[...historico].reverse().map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-1">
                <span>{formatarData(p.observed_on)} · {formatarMoeda(p.price)}{p.airline && ` · ${p.airline}`}</span>
                <IconButton label="Remover este preço" onClick={() => priceLogs.remove(p.id)}><Trash2 aria-hidden /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
