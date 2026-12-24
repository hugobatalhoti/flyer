import { History, List, Plus } from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flag, nomePais } from '@/components/Flag'
import { ResponsiveDialog } from '@/components/ResponsiveDialog'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TripFormDialog } from '@/features/viagens/TripForm'
import { useDesktop } from '@/hooks/use-media-query'
import { agruparPorLugar, agruparPorPais, resumo, viagensVisitadas } from '@/lib/countries'
import { destinations, expenses, trips } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import { rotuloDaViagem } from '@/lib/destinos'
import { cn } from '@/lib/utils'
import { MapaMundi } from './MapaMundi'
import { ComPreview } from './PreviewLugar'

export function MapaPage() {
  const desktop = useDesktop()
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const [ano, setAno] = useState('todos')
  const [destaque, setDestaque] = useState<string | null>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [nova, setNova] = useState(false)
  const [lista, setLista] = useState(false)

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

  const filtroAno = (
    <Select value={ano} onValueChange={mudarAno}>
      <SelectTrigger className="h-11 w-40 bg-card shadow-sm md:h-9" aria-label="Filtrar por ano"><SelectValue placeholder="Ano" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="todos">Todos os anos</SelectItem>
        {anos.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
      </SelectContent>
    </Select>
  )

  /** Números, viagens por país e detalhes do país escolhido (painel flutuante no desktop, gaveta no celular). */
  const conteudoLista = (
    <div className="grid gap-4 pb-4">
      <dl className="grid grid-cols-3 divide-x rounded-lg ring-1 ring-border">
        {[['Países', r.paises], ['Lugares', lugaresVisitados], ['Na lista', naLista]].map(([rot, val]) => (
          <div key={rot} className="min-w-0 px-3 py-2">
            <dt className="truncate text-xs text-muted-foreground">{rot}</dt>
            <dd className="text-xl font-semibold tracking-tight"><AnimatedNumber valor={Number(val)} formato="inteiro" /></dd>
          </div>
        ))}
      </dl>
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
      {doPais && (
        <div>
          <h2 className="mb-1 flex items-center gap-2 text-sm font-medium"><Flag code={doPais.code} className="h-4 w-6" />{nomePais(doPais.code)}<span className="font-normal text-muted-foreground">· {doPais.viagens.length} {doPais.viagens.length === 1 ? 'viagem' : 'viagens'}</span></h2>
          <ul className="grid divide-y">
            {doPais.viagens.map(({ viagem, gasto }) => (
              <li key={viagem.id}>
                <Link to={`/viagens/${viagem.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:underline">
                  <span className="min-w-0"><span className="block truncate font-medium">{rotuloDaViagem(viagem, dests)}</span><span className="text-muted-foreground">{formatarData(viagem.start_date)} a {formatarData(viagem.end_date)}</span></span>
                  <span className="shrink-0 font-semibold"><AnimatedNumber valor={gasto} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )

  const vazio = viagens.filter((t) => t.status === 'concluida').length === 0

  return (
    <Carregavel>
      <h1 className="sr-only">Mapa de viagens</h1>
      {vazio ? (
        <div className="grid gap-4 p-4 md:p-6">
          <EmptyState icone={History} titulo="Nenhuma viagem concluída ainda" texto="Quando uma viagem for marcada como concluída, ou cadastrada como viagem passada, ela aparece aqui. Destinos da lista de desejos não entram no mapa." />
          <div><Button onClick={() => setNova(true)}><Plus aria-hidden />Adicionar viagem passada</Button></div>
        </div>
      ) : (
        // Tela cheia: o mapa ocupa toda a área entre o cabeçalho e a barra inferior, sem cartão nem margem
        <div className="relative h-[calc(100dvh-var(--topo)-4.25rem-var(--reserva-inf))] w-full overflow-hidden md:h-[calc(100dvh-4rem)]">
          <MapaMundi lugares={lugares} destaque={destaque} selecionado={selecionado} aoDestacar={setDestaque} aoSelecionar={setSelecionado} />

          {desktop ? (
            <>
              <aside aria-label="Resumo e viagens por país" className="absolute top-3 left-3 flex max-h-[calc(100%-1.5rem)] w-80 flex-col gap-3 overflow-y-auto rounded-xl ring-1 ring-border bg-card/95 p-3 shadow-sm backdrop-blur">
                {filtroAno}
                {conteudoLista}
              </aside>
              <div className="absolute top-3 right-16"><Button onClick={() => setNova(true)}><Plus aria-hidden />Adicionar viagem passada</Button></div>
            </>
          ) : (
            <>
              <div className="absolute top-3 left-3">{filtroAno}</div>
              <div className="absolute inset-x-3 bottom-8 flex gap-2">
                <Button variant="outline" className="h-12 flex-1 bg-card shadow-sm" onClick={() => setLista(true)}><List aria-hidden />Países e viagens</Button>
                <Button className="h-12 flex-1 shadow-sm" onClick={() => setNova(true)}><Plus aria-hidden />Viagem passada</Button>
              </div>
              <ResponsiveDialog aberto={lista} aoMudar={setLista} titulo="Países e viagens" descricao="Toque num país para aproximar o mapa.">{conteudoLista}</ResponsiveDialog>
            </>
          )}
        </div>
      )}
      <TripFormDialog aberto={nova} aoMudar={setNova} modo="passada" />
    </Carregavel>
  )
}
