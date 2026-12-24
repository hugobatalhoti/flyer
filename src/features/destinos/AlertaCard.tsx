import { AcoesDoCard } from '@/components/AcoesDoCard'
import { BellRing, CalendarSearch, ExternalLink, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { precoNormal } from '@/lib/alertaPassagem'
import { nomeDoAeroporto } from '@/lib/catalogos/aeroportos'
import { priceLogs, removerAlerta } from '@/lib/data/store'
import { periodoCompacto, somarDias } from '@/lib/datas'
import { formatarData, formatarMoeda, hojeISO } from '@/lib/finance'
import { linkGoogleVoos, melhorData, metaAtingida } from '@/lib/prices'
import type { PriceLog, PriceWatch } from '@/lib/types'

/** `historico`: preços das datas escolhidas. `registros`: todos, com os dias próximos. O app guarda por pessoa e mostra para o casal. */
export function AlertaCard({ alerta: a, historico, registros }: { alerta: PriceWatch; historico: PriceLog[]; registros: PriceLog[] }) {
  const atingida = metaAtingida(historico, a.target_price)
  const ultimo = historico.at(-1)
  const menor = historico.length ? Math.min(...historico.map((p) => p.price)) : null
  const normal = precoNormal(historico.filter((p) => p.observed_on >= somarDias(hojeISO(), -60)).map((p) => p.price))
  const melhor = melhorData(registros, a, hojeISO())
  const [aberto, setAberto] = useState(false)

  return (
    <Card data-testid="alerta-passagem">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{a.label}</CardTitle>
              {atingida && <Badge variant="outline" className="border-foreground"><BellRing aria-hidden />Meta atingida</Badge>}
            </div>
            <CardDescription>De {nomeDoAeroporto(a.origin)} para {nomeDoAeroporto(a.destination_code)}, {a.max_stops === 0 ? 'só voo direto' : a.max_stops === 1 ? 'até 1 escala' : 'até 2 escalas'}, sem espera longa. Avisa só {a.target_price > 0 ? `até ${formatarMoeda(a.target_price * 2)} para o casal ou bem abaixo do normal` : 'quando ficar bem abaixo do normal'}.</CardDescription>
          </div>
          <ConfirmDelete titulo="Excluir este alerta?" descricao="O histórico de preços dele também será apagado." aoConfirmar={() => removerAlerta(a.id)}>
            <IconButton label="Excluir alerta"><Trash2 aria-hidden /></IconButton>
          </ConfirmDelete>
        </div>
      </CardHeader>
      <CardContent className="grid gap-5">
        {ultimo ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Nas datas de vocês</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{formatarMoeda(ultimo.price * 2)}</p>
              <p className="mt-1 text-sm text-muted-foreground">Para o casal, em {formatarData(ultimo.observed_on)}{ultimo.airline && `. ${ultimo.airline}`}. {normal ? `O normal é ${formatarMoeda(normal * 2)}.` : `Menor já visto: ${formatarMoeda(menor! * 2)}.`}</p>
            </div>
            {melhor && (
              <div>
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarSearch className="size-4" aria-hidden />Dias mais baratos por perto</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{formatarMoeda(melhor.preco * 2)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{melhor.dasDatas ? 'As datas de vocês já são as mais baratas.' : `De ${periodoCompacto(melhor.ida, melhor.volta)}, ${formatarMoeda((ultimo.price - melhor.preco) * 2)} a menos para o casal.`}</p>
              </div>
            )}
          </div>
        ) : (
          <p className="flex items-start gap-2 text-sm text-muted-foreground"><RefreshCw className="mt-1 size-4 shrink-0" aria-hidden />Ainda sem preço. A consulta é automática, todo dia de manhã, e mostra só opções sem espera longa.</p>
        )}
        {historico.length >= 2 && (
          <ChartContainer config={{ price: { label: 'Preço', color: 'var(--chart-1)' } }} className="aspect-auto h-44 w-full">
            <LineChart data={historico.map((p) => ({ data: formatarData(p.observed_on).slice(0, 5), price: p.price * 2 }))} margin={{ left: 8, right: 16, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="data" tickLine={false} axisLine={false} />
              <YAxis width={60} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={(v) => `R$${v}`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              {a.target_price > 0 && <ReferenceLine y={a.target_price * 2} stroke="var(--chart-3)" strokeDasharray="6 4" label={{ value: 'Meta', position: 'insideTopLeft', fill: 'var(--foreground)', fontSize: 12 }} />}
              <Line dataKey="price" stroke="var(--chart-1)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--chart-1)' }} />
            </LineChart>
          </ChartContainer>
        )}
        <AcoesDoCard>
          {historico.length > 0 && <Button variant="outline" onClick={() => setAberto((x) => !x)}>{aberto ? 'Ocultar histórico' : 'Ver histórico'}</Button>}
          <Button asChild><a href={linkGoogleVoos(melhor ? { ...a, window_start: melhor.ida, window_end: melhor.volta } : a)} target="_blank" rel="noreferrer"><ExternalLink aria-hidden />Abrir no Google Voos</a></Button>
        </AcoesDoCard>
        {aberto && (
          <ul className="grid divide-y rounded-md border text-sm">
            {[...historico].reverse().map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-1">
                <span>{formatarData(p.observed_on)} · {formatarMoeda(p.price * 2)}{p.airline && ` · ${p.airline}`}</span>
                <IconButton label="Remover este preço" onClick={() => priceLogs.remove(p.id)}><Trash2 aria-hidden /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
