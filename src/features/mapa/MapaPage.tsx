import { History, Plus } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag, nomePais } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TripFormDialog } from '@/features/viagens/TripForm'
import { agruparPorLugar, agruparPorPais, resumo, viagensVisitadas } from '@/lib/countries'
import { destinations, expenses, trips } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import { rotuloDaViagem } from '@/lib/destinos'
import { cn } from '@/lib/utils'
import { MapaMundi } from './MapaMundi'
import { ComPreview } from './PreviewLugar'

export function MapaPage() {
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const [ano, setAno] = useState('todos')
  const [destaque, setDestaque] = useState<string | null>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [nova, setNova] = useState(false)

  const anos = useMemo(() => [...new Set(viagens.filter((t) => t.status === 'concluida').map((t) => Number(t.start_date.slice(0, 4))))].sort((a, b) => b - a), [viagens])
  const visitadas = useMemo(() => viagensVisitadas(viagens, gastos, ano === 'todos' ? 'todos' : Number(ano)), [viagens, gastos, ano])
  const paises = useMemo(() => agruparPorPais(visitadas), [visitadas])
  const dests = destinations.useRows()
  const lugares = useMemo(() => agruparPorLugar(visitadas, dests), [visitadas, dests])
  const r = resumo(visitadas)
  const lugaresVisitados = new Set(visitadas.map((v) => `${v.viagem.country_code}:${v.viagem.place.trim().toLowerCase()}`)).size
  const naLista = dests.filter((d) => d.status !== 'visitado').length
  const doPais = paises.find((p) => p.code === selecionado)

  function mudarAno(v: string) {
    setAno(v)
    setSelecionado(null)
  }

  return (
    <>
      <PageHeader titulo="Mapa de viagens" descricao="Os lugares que vocês já visitaram e os números da jornada."
        acao={<Button onClick={() => setNova(true)}><Plus aria-hidden />Adicionar viagem passada</Button>} />
      <Carregavel>
        <div className="mb-4 max-w-[12rem]">
          <Select value={ano} onValueChange={mudarAno}>
            <SelectTrigger className="w-full" aria-label="Filtrar por ano"><SelectValue placeholder="Ano" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os anos</SelectItem>
              {anos.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {viagens.filter((t) => t.status === 'concluida').length === 0 ? (
          <EmptyState icone={History} titulo="Nenhuma viagem concluída ainda" texto="Quando uma viagem for marcada como concluída, ou cadastrada como viagem passada, ela aparece aqui. Destinos da lista de desejos não entram no mapa." />
        ) : (
          <div className="grid gap-4">
            <Card>
              <CardContent className="grid grid-cols-3 divide-x">
                {[['Países visitados', String(r.paises)], ['Lugares visitados', String(lugaresVisitados)], ['Ainda na lista de desejos', String(naLista)]].map(([rot, val]) => (
                  <div key={rot} className="min-w-0 px-3 first:pl-0 last:pr-0 md:px-6">
                    <p className="text-sm text-muted-foreground">{rot}</p>
                    <p className="text-base font-semibold tracking-tight min-[420px]:text-xl sm:text-3xl"><AnimatedNumber valor={Number(val)} formato="inteiro" /></p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Mapa de viagens</CardTitle><CardDescription>Passe o mouse ou toque num lugar para ver o país na lista. Clique para aproximar.</CardDescription></CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                <MapaMundi lugares={lugares} destaque={destaque} selecionado={selecionado} aoDestacar={setDestaque} aoSelecionar={setSelecionado} />
                <div>
                  <h2 className="mb-2 text-sm font-medium">Viagens por país</h2>
                  <ToggleGroup type="single" orientation="vertical" value={selecionado ?? 'todas'} onValueChange={(v) => setSelecionado(v && v !== 'todas' ? v : null)} aria-label="Viagens por país" className="w-full flex-col items-stretch gap-1">
                    <ToggleGroupItem value="todas" className="h-auto min-h-11 w-full justify-between rounded-md px-3 py-2"><span>Todas as viagens</span><span className="font-semibold"><AnimatedNumber valor={r.viagens} formato="inteiro" /></span></ToggleGroupItem>
                    {paises.map((p) => (
                      <ComPreview key={p.code} filtro={{ pais: p.code }} titulo={nomePais(p.code)} code={p.code} somenteMouse>
                      <ToggleGroupItem value={p.code} onMouseEnter={() => setDestaque(p.code)} onMouseLeave={() => setDestaque(null)} onFocus={() => setDestaque(p.code)} onBlur={() => setDestaque(null)}
                        className={cn('h-auto min-h-11 w-full justify-start gap-2 rounded-md px-3 py-2', destaque === p.code && 'bg-accent')}>
                        <Flag code={p.code} /><span className="flex-1 text-left">{nomePais(p.code)}</span><span className="font-semibold">{p.viagens.length}</span>
                      </ToggleGroupItem>
                      </ComPreview>
                    ))}
                  </ToggleGroup>
                </div>
              </CardContent>
            </Card>

            {doPais && (
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Flag code={doPais.code} className="h-5 w-7" />{nomePais(doPais.code)}</CardTitle><CardDescription>{doPais.viagens.length} {doPais.viagens.length === 1 ? 'viagem' : 'viagens'}</CardDescription></CardHeader>
                <CardContent>
                  <ul className="grid divide-y">
                    {doPais.viagens.map(({ viagem, gasto }) => (
                      <li key={viagem.id}>
                        <Link to={`/viagens/${viagem.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:underline">
                          <span><span className="font-medium">{rotuloDaViagem(viagem, dests)}</span> · {formatarData(viagem.start_date)} a {formatarData(viagem.end_date)}</span>
                          <span className="font-semibold"><AnimatedNumber valor={gasto} /></span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </Carregavel>
      <TripFormDialog aberto={nova} aoMudar={setNova} modo="passada" />
    </>
  )
}
