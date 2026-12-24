import { AcoesDoCard } from '@/components/AcoesDoCard'
import { ArrowLeft, BedDouble, BellPlus, Bus, Car, CarTaxiFront, ChevronDown, Clock, ExternalLink, Fuel, Moon, Plane, Star, Ticket, Undo2, Utensils, X } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { CardRecolhivel } from '@/components/CardRecolhivel'
import { DatePicker } from '@/components/DatePicker'
import { nomePais } from '@/components/Flag'
import { IconButton } from '@/components/IconButton'
import { Segmentado } from '@/components/Segmentado'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { avisoDeViagemNova } from '@/lib/avisos'
import { guiaDoDestino, type DiaGuia } from '@/lib/catalogos/guias'
import { definirEscolha, salvarOrcamento } from '@/lib/data/orcamentos'
import { buscarDias, buscarRota } from '@/lib/data/pontos'
import { sincronizarStatusDestinos } from '@/lib/data/statusDestinos'
import { garantirVinculos, goals, itinerary, notificarParceiro, priceLogs, trips, watches } from '@/lib/data/store'
import { periodoCompacto, lerData } from '@/lib/datas'
import { formatarData, formatarMoeda, hojeISO } from '@/lib/finance'
import { GASOLINA, KM_POR_LITRO } from '@/lib/deslocamento'
import { linkDoLugar, linksDeHospedagem, linksDeTransporte, type Link } from '@/lib/links'
import { totalDaMeta } from '@/lib/metaCustos'
import { historicoDoAlerta } from '@/lib/prices'
import { countTripDays } from '@/lib/datas'
import { textoDuracao } from '@/lib/roteiro'
import { escolhaPadrao, idaSugerida, montarBase, montarPlano, mesDaEpoca, noitesDoRitmo, ORIGEM, rotuloMeio, rotuloPadrao, simular, textoTempo, tituloMeio, type Base, type Escolha, type Meio, type Opcao, type Padrao, type Plano, type Ritmo, type Rota } from '@/lib/simulacao'
import type { Destination } from '@/lib/types'

const ICONE = { carro: Car, onibus: Bus, aviao: Plane }
const IconeMeio = ({ meio }: { meio: Meio }) => { const I = ICONE[meio]; return <I className="size-4 shrink-0 text-muted-foreground" aria-hidden /> }
/** Para rodar no destino: gasolina se foram de carro, Uber se foram de ônibus ou avião. */
const rotuloLocal = (m: Meio) => (m === 'carro' ? 'gasolina para rodar lá' : 'Uber entre os passeios')
const IconeLocal = ({ meio }: { meio: Meio }) => { const I = meio === 'carro' ? Fuel : CarTaxiFront; return <I className="size-4 shrink-0 text-muted-foreground" aria-hidden /> }
const noitesTexto = (n: number) => `${n} ${n === 1 ? 'noite' : 'noites'}`
const reais = (n: number) => formatarMoeda(Math.round(n)).replace(/,00$/, '')
const diaLongo = (iso: string) => lerData(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })

function Links({ links }: { links: Link[] }) {
  return <div className="flex flex-wrap gap-2">{links.map((l) => <Button key={l.rotulo} variant="outline" size="sm" className="min-h-11 md:min-h-8" asChild><a href={l.url} target="_blank" rel="noreferrer noopener">{l.rotulo}<ExternalLink aria-hidden /></a></Button>)}</div>
}

/** Último preço de voo registrado para o destino nos últimos 30 dias (por pessoa, ida e volta). */
function precoVisto(destinoId: string, logs: ReturnType<typeof priceLogs.all>, alertas: ReturnType<typeof watches.all>) {
  const limite = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10)
  return alertas.filter((a) => a.destination_id === destinoId).flatMap((a) => historicoDoAlerta(logs, a.id)).filter((l) => l.observed_on >= limite).sort((a, b) => a.observed_on.localeCompare(b.observed_on)).at(-1)
}

export function Simulacao({ destino }: { destino: Destination }) {
  const guia = guiaDoDestino(destino)
  const [ida, setIda] = useState(() => trips.all().filter((t) => t.destination_id === destino.id && t.start_date > hojeISO()).map((t) => t.start_date).sort()[0] ?? idaSugerida(hojeISO(), mesDaEpoca(destino.ideal_season ?? '') ?? guia?.mesSugerido))
  const [ritmo, setRitmo] = useState<Ritmo>('completo')
  const [aberta, setAberta] = useState<Escolha>()
  const [rota, setRota] = useState<Rota | null>(null)
  const [dias, setDias] = useState<DiaGuia[] | null>(null)
  const [buscando, setBuscando] = useState(!guia)
  const visto = precoVisto(destino.id, priceLogs.useRows(), watches.useRows())
  const { latitude, longitude, country_code } = destino
  const semLugar = latitude == null || longitude == null

  // Destino sem guia próprio: rota e pontos turísticos vêm de bases abertas
  useEffect(() => {
    if (guia || latitude == null || longitude == null) return
    let vivo = true
    setBuscando(true)
    void Promise.all([buscarRota({ latitude, longitude }), buscarDias({ latitude, longitude })]).then(([r, d]) => { if (vivo) { setRota(r); setDias(d); setBuscando(false) } })
    return () => { vivo = false }
  }, [guia, latitude, longitude])

  const base = useMemo(() => {
    if (latitude == null || longitude == null) return null
    const b = montarBase({ latitude, longitude, country_code }, guia ?? (dias ? { dias } : undefined), rota ?? undefined)
    if (visto && b.meios.aviao) b.meios.aviao = { ...b.meios.aviao, referencia: visto.price }
    return b
  }, [latitude, longitude, country_code, guia, dias, rota, visto])

  if (semLugar || !base) return <p className="text-sm text-muted-foreground">Ainda não temos a localização deste destino. Abram o app com internet e voltem aqui.</p>
  if (buscando) return <p className="text-sm text-muted-foreground" role="status">Procurando a rota e os principais pontos turísticos…</p>
  if (aberta) return <Detalhe destino={destino} base={base} ida={ida} aoMudarIda={setIda} inicial={aberta} aoVoltar={() => { setAberta(undefined); scrollTo({ top: 0 }) }} />

  const opcoes = simular(base, ida, destino.place, ritmo)
  const ideal = noitesDoRitmo(base, ida, 'completo')
  return (
    <div className="grid gap-5">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
          <div className="grid w-full gap-2 sm:w-56"><Label htmlFor="sim-ida">Data de ida</Label><DatePicker id="sim-ida" valor={ida} aoMudar={(d) => d && setIda(d)} desde={hojeISO()} /></div>
          <div className="grid w-full gap-2 sm:w-96"><Label>Ritmo e noites no destino</Label>
            <Segmentado rotulo="Ritmo e noites no destino" valor={ritmo} aoMudar={setRitmo} opcoes={(['essencial', 'completo', 'folga'] as const).map((r) => ({ valor: r, rotulo: `${{ essencial: 'Essencial', completo: 'Completo', folga: 'Com folga' }[r]} · ${noitesDoRitmo(base, ida, r)}` }))} />
          </div>
        </div>
        <p className="max-w-3xl text-sm text-muted-foreground">
          <>Sugestão para {destino.place}: <strong className="font-medium text-foreground">{noitesTexto(ideal)}, {ideal + 1} dias</strong>. </>
          {guia?.resumo} Saindo de {ORIGEM.nome}. Os valores são uma média para planejar, não uma cotação.
          {base.carroLonge && ` De carro seriam ${textoTempo(base.carroLonge)} por trecho, por isso ele não entra na comparação.`}
        </p>
        {!guia && base.dias.length > 0 && <p className="max-w-3xl text-sm text-muted-foreground">Este roteiro foi montado automaticamente com os lugares mais conhecidos da região. Confiram horários e ingressos.</p>}
        {base.dias.length === 0 && <p className="max-w-3xl text-sm text-muted-foreground">Não encontramos pontos turísticos suficientes para montar o roteiro. Os dias ficam livres para vocês preencherem.</p>}
      </div>
      <div className="@container"><ul className="grid items-stretch gap-4 @2xl:grid-cols-3">
        {opcoes.map((o, i) => <li key={o.id} className="flex"><CartaoDaOpcao o={o} base={base} recomendada={i === 0} aoAbrir={() => { setAberta(o.escolha); scrollTo({ top: 0 }) }} /></li>)}
      </ul></div>
    </div>
  )
}

function CartaoDaOpcao({ o, base, recomendada, aoAbrir }: { o: Opcao; base: Base; recomendada: boolean; aoAbrir: () => void }) {
  const { escolha: e, plano: p } = o
  return (
    <Card className={`w-full ${recomendada ? 'ring-foreground' : ''}`} data-testid="opcao-simulacao">
      <CardContent className="flex flex-1 flex-col gap-6 px-6">
        <div className="grid gap-1">
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-lg font-semibold"><IconeMeio meio={e.meio} />{tituloMeio[e.meio]}</p>
            {recomendada && <Badge><Star aria-hidden />Recomendada</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{o.motivo}</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums">{reais(p.custos.total)}</p>
          <p className="text-sm text-muted-foreground">para o casal, com tudo</p>
        </div>
        <ul className="grid gap-4 py-1 text-sm">
          <Fato icone={<Clock className="size-4" aria-hidden />}>{textoTempo(base.meios[e.meio]!.min)} de viagem em cada trecho{p.noitesNaEstrada > 0 && `, com ${noitesTexto(p.noitesNaEstrada)} na estrada ao todo`}</Fato>
          <Fato icone={<Moon className="size-4" aria-hidden />}>{noitesTexto(e.noites)} no destino, {periodoCompacto(p.inicio, p.fim)}</Fato>
          <Fato icone={<IconeMeio meio={e.meio} />}>{reais(p.custos.transporte)} de {e.meio === 'carro' ? 'gasolina' : 'passagens'}, ida e volta</Fato>
          <Fato icone={<BedDouble className="size-4" aria-hidden />}>{rotuloPadrao[e.padrao]}, {reais(p.custos.hospedagem)}</Fato>
          <Fato icone={<Utensils className="size-4" aria-hidden />}>{reais(p.custos.comida + p.custos.passeios)} de comida e passeios</Fato>
          <Fato icone={<IconeLocal meio={e.meio} />}>{reais(p.custos.local)} de {rotuloLocal(e.meio)}</Fato>
        </ul>
        <AcoesDoCard><Button variant={recomendada ? 'default' : 'outline'} onClick={aoAbrir}>Ver roteiro e links</Button></AcoesDoCard>
      </CardContent>
    </Card>
  )
}
const Fato = ({ icone, children }: { icone: ReactNode; children: ReactNode }) => <li className="flex items-start gap-2"><span className="mt-1 shrink-0 text-muted-foreground">{icone}</span><span className="min-w-0">{children}</span></li>

function criarViagem(destino: Destination, e: Escolha, p: Plano, links: { transporte: string; hospedagem: string }) {
  const nome = destino.place
  const viagem = trips.insert({
    name: nome, destination_id: destino.id, place: destino.place, country_code: destino.country_code, latitude: destino.latitude, longitude: destino.longitude, coords_ok: destino.coords_ok,
    start_date: p.inicio, end_date: p.fim, budget: 0, currency: 'BRL', status: 'planejando', approx_total: null, checklist_seeded: false, lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null,
  })
  // antes de qualquer redesenho da tela: o roteiro pronto entra junto com a viagem
  p.dias.flatMap((d) => d.itens).forEach((x, n) => itinerary.insert({
    trip_id: viagem.id, day: x.dia, title: x.titulo, time: x.hora, place: x.lugar, place_name: x.lugar || null, place_lat: x.lat, place_lng: x.lng,
    notes: x.nota, opening_hours: '', open_time: null, close_time: null, open_24h: false, duration_min: x.dur, sort_order: n, seed_key: `sim:${n}`,
    cost_info: x.lugar || x.refeicao ? { valor: x.custo, ...(x.refeicao && { refeicao: true }), ...(x.incluso && { transporteIncluso: true }) } : null,
  }))
  const comum = { currency: 'BRL' as const, exchange_rate: 1, quality: null, includes: [], pros: [], cons: [], notes: 'Estimativa da simulação. Troquem pelo preço real quando reservarem.' }
  const naEstrada = p.custos.hospedagem - e.noites * e.diaria
  definirEscolha(salvarOrcamento(viagem.id, {
    ...comum, name: `${noitesTexto(e.noites)} · ${rotuloPadrao[e.padrao]}`, category: 'hospedagem', kind: e.padrao === 'simples' ? 'Pousada' : 'Hotel', amount: e.noites * e.diaria, per_person: false, link: links.hospedagem, schedule: { noites: String(e.noites) },
    extras: naEstrada > 0 ? [{ id: crypto.randomUUID(), name: `Pernoite na estrada (${noitesTexto(p.noitesNaEstrada)})`, amount: naEstrada, per_person: false }] : [],
  }), true)
  definirEscolha(salvarOrcamento(viagem.id, { ...comum, name: `${rotuloMeio[e.meio]} ida e volta`, category: 'passagem', kind: e.meio === 'aviao' ? 'Avião' : e.meio === 'carro' ? 'Carro próprio' : 'Ônibus', amount: e.passagem, per_person: e.meio !== 'carro', link: links.transporte, schedule: {}, extras: [] }), true)
  const dias = countTripDays(p.inicio, p.fim).dias
  goals.insert({ kind: 'financeira_viagem', title: `Viagem: ${nome}`, base_amount: p.meta.antes, planned_costs: p.meta.naViagem, target_amount: totalDaMeta(p.meta.antes, p.meta.naViagem, dias), target_quantity: null, deadline: p.inicio, year: null, trip_id: viagem.id, destination_id: null, status: 'ativa', scope: 'casal' })
  notificarParceiro('viagem', (quem) => avisoDeViagemNova(quem, { nome, inicio: p.inicio, fim: p.fim }), `/viagens/${viagem.id}`)
  garantirVinculos()
  sincronizarStatusDestinos()
  return viagem.id
}

function Detalhe({ destino, base, ida, aoMudarIda, inicial, aoVoltar }: { destino: Destination; base: Base; ida: string; aoMudarIda: (d: string) => void; inicial: Escolha; aoVoltar: () => void }) {
  const navegar = useNavigate()
  const guia = guiaDoDestino(destino)
  const [e, setE] = useState(inicial)
  const [linkTransporte, setLinkTransporte] = useState('')
  const [linkHospedagem, setLinkHospedagem] = useState('')
  const alertas = watches.useRows()
  const t = base.meios[e.meio]!
  const p = montarPlano(base, e, ida, destino.place)
  const lugar = { place: destino.place, country_code: destino.country_code, state_code: destino.state_code, pais: nomePais(destino.country_code) }
  const numero = (v: string) => Math.max(0, Number(v.replace(/\D/g, '')) || 0)
  const jaAvisa = !!guia?.aeroporto && alertas.some((a) => a.destination_id === destino.id && a.window_start === p.inicio && a.window_end === p.checkout)
  const campo = (id: string, rotulo: string, valor: number, mudar: (n: number) => void) => (
    <div className="grid content-start gap-2"><Label htmlFor={id}>{rotulo}</Label><Input id={id} inputMode="numeric" value={valor || ''} onChange={(ev) => mudar(numero(ev.target.value))} /></div>
  )
  const endereco = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : '')

  function avisar() {
    watches.insert({ destination_id: destino.id, label: `${destino.place}, ${periodoCompacto(p.inicio, p.checkout)}`, origin: guia!.origemAerea ?? ORIGEM.aeroporto, destination_code: guia!.aeroporto!, window_start: p.inicio, window_end: p.checkout, target_price: e.passagem })
    toast.success('Alerta de passagem criado.', { description: `Meta de ${reais(e.passagem * 2)} para o casal. Ele aparece na aba Passagens.` })
  }

  const linhas = [
    { icone: <IconeMeio meio={e.meio} />, rotulo: e.meio === 'carro' ? 'Gasolina da ida e volta' : 'Passagens', valor: p.custos.transporte },
    { icone: <BedDouble className="size-4" aria-hidden />, rotulo: 'Hospedagem', valor: p.custos.hospedagem },
    { icone: <Utensils className="size-4" aria-hidden />, rotulo: 'Comida', valor: p.custos.comida },
    { icone: <Ticket className="size-4" aria-hidden />, rotulo: 'Passeios', valor: p.custos.passeios },
    { icone: <IconeLocal meio={e.meio} />, rotulo: e.meio === 'carro' ? 'Gasolina para rodar lá' : 'Uber no destino', valor: p.custos.local },
  ]
  const tirar = (titulo: string) => setE({ ...e, passeios: null, tirados: [...(e.tirados ?? []), titulo] })

  return (
    <div className="@container/detalhe"><div className="grid gap-8" data-testid="detalhe-simulacao">
      <div className="grid gap-2">
        <div><Button variant="ghost" size="sm" className="-ml-3 min-h-11 md:min-h-8" onClick={aoVoltar}><ArrowLeft aria-hidden />As três opções</Button></div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="grid gap-1">
            <h2 className="text-2xl font-semibold tracking-tight">{destino.place} {tituloMeio[e.meio].toLowerCase()}</h2>
            <p className="text-muted-foreground">{noitesTexto(e.noites)} no destino, {periodoCompacto(p.inicio, p.fim)}</p>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-8 @[44rem]:grid-cols-[minmax(0,1fr)_18rem] @[44rem]:gap-6 @[64rem]:grid-cols-[minmax(0,1fr)_26rem] @[64rem]:gap-8 @[76rem]:grid-cols-[minmax(0,1fr)_32rem]">
      <div className="grid min-w-0 gap-8">
      <div className="@container grid gap-4" data-testid="opcoes-detalhe">
        <CardRecolhivel id="sim-transporte" titulo="Transporte" icone={ICONE[e.meio]} resumo={`${rotuloMeio[e.meio]}, ${reais(p.custos.transporte)}`}>
          <CardContent className="grid gap-6 py-6">
            <Segmentado className="w-full sm:max-w-sm" rotulo="Transporte" valor={e.meio} aoMudar={(meio: Meio) => { setLinkTransporte(''); setE({ ...e, meio, passagem: base.meios[meio]!.referencia }) }} opcoes={(Object.keys(base.meios) as Meio[]).map((m) => ({ valor: m, rotulo: rotuloMeio[m] }))} />
            <p className="text-sm text-muted-foreground">{textoTempo(t.min)}{t.km ? ` e ${t.km.toLocaleString('pt-BR')} km` : ''} por trecho. {e.meio === 'carro' ? `Gasolina a ${reais(GASOLINA)} o litro, fazendo ${KM_POR_LITRO} km por litro. Pedágios à parte.` : `Costuma ficar entre ${reais(t.de * 4)} e ${reais(t.ate * 4)} para o casal, ida e volta.`} {t.nota}</p>
            <div className="grid gap-4 @md:grid-cols-[10rem_minmax(0,1fr)]">
              {campo('sim-passagem', e.meio === 'carro' ? 'Gasolina (R$)' : 'Para o casal (R$)', p.custos.transporte, (v) => setE({ ...e, passagem: e.meio === 'carro' ? v : v / 2 }))}
              <div className="grid content-start gap-2"><Label htmlFor="sim-link-t">Link escolhido (opcional)</Label><Input id="sim-link-t" type="url" inputMode="url" placeholder="Colem o endereço" value={linkTransporte} onChange={(ev) => setLinkTransporte(ev.target.value)} /></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Links links={linksDeTransporte(e.meio, lugar, p.inicio, p.checkout, { origem: guia?.origemAerea, destino: guia?.aeroporto })} />
              {e.meio === 'aviao' && guia?.aeroporto && <Button variant="secondary" size="sm" className="min-h-11 md:min-h-8" disabled={jaAvisa || !e.passagem} onClick={avisar}><BellPlus aria-hidden />{jaAvisa ? 'Alerta criado' : 'Avisar quando baixar'}</Button>}
            </div>
          </CardContent>
        </CardRecolhivel>

        <CardRecolhivel id="sim-hospedagem" titulo="Hospedagem" icone={BedDouble} resumo={`${noitesTexto(e.noites)}, ${reais(p.custos.hospedagem)}`}>
          <CardContent className="grid gap-6 py-6">
            <Segmentado className="w-full sm:max-w-sm" rotulo="Hospedagem" valor={e.padrao} aoMudar={(padrao: Padrao) => setE({ ...e, padrao, diaria: escolhaPadrao(base, e.meio, padrao, e.noites).diaria })} opcoes={[{ valor: 'simples', rotulo: 'Simples' }, { valor: 'intermediario', rotulo: 'Intermediária' }, { valor: 'superior', rotulo: 'Superior' }]} />
            <p className="text-sm text-muted-foreground">Entrada em {formatarData(p.checkin)} e saída em {formatarData(p.checkout)}.{p.noitesNaEstrada > 0 && ` O total inclui ${noitesTexto(p.noitesNaEstrada)} em pousada simples na estrada.`}</p>
            <div className="grid grid-cols-2 gap-4 @md:grid-cols-[6rem_8rem_minmax(0,1fr)]">
              {campo('sim-noites', 'Noites', e.noites, (n) => setE({ ...e, noites: Math.min(30, Math.max(1, n)) }))}
              {campo('sim-diaria', 'Diária (R$)', e.diaria, (diaria) => setE({ ...e, diaria }))}
              <div className="col-span-2 grid content-start gap-2 @md:col-span-1"><Label htmlFor="sim-link-h">Link escolhido (opcional)</Label><Input id="sim-link-h" type="url" inputMode="url" placeholder="Colem o endereço" value={linkHospedagem} onChange={(ev) => setLinkHospedagem(ev.target.value)} /></div>
            </div>
            <Links links={linksDeHospedagem(lugar, p.checkin, p.checkout)} />
          </CardContent>
        </CardRecolhivel>
      </div>

      <section className="grid gap-4" aria-labelledby="sim-roteiro">
        <h3 id="sim-roteiro" className="text-lg font-semibold">Roteiro dia a dia</h3>
        <ol className="divide-y overflow-hidden rounded-xl ring-1 ring-border bg-card shadow-sm" data-testid="roteiro-simulado">
          {p.dias.map((d, n) => (
            <li key={d.data}>
              <Collapsible>
                <CollapsibleTrigger className="group flex min-h-16 w-full items-center gap-3 px-6 py-4 text-left outline-none hover:bg-accent/50 focus-visible:bg-accent">
                  <span className="min-w-0 flex-1"><span className="block font-semibold">Dia {n + 1}, {diaLongo(d.data)}</span><span className="block text-sm text-muted-foreground">{d.titulo}</span></span>
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" aria-hidden />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <ul className="grid gap-5 px-6 pt-2 pb-6">
                    {d.itens.map((x) => (
                      <li key={x.titulo + x.hora} className="flex gap-4 text-sm">
                        <span className="w-11 shrink-0 font-medium tabular-nums">{x.hora}</span>
                        <div className="grid min-w-0 flex-1 gap-1">
                          {x.lugar ? <a href={linkDoLugar(x.lugar)} target="_blank" rel="noreferrer noopener" className="w-fit font-medium underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-foreground">{x.titulo}<span className="sr-only"> (abre o mapa)</span></a> : <p className="font-medium">{x.titulo}</p>}
                          {(x.dur || x.custo > 0) && <p className="text-muted-foreground">{[x.dur && `Cerca de ${textoDuracao(x.dur)}`, x.custo > 0 && `${reais(x.custo * 2)} para o casal`].filter(Boolean).join(', ')}</p>}
                          {x.nota && <p className="text-muted-foreground">{x.nota}</p>}
                        </div>
                        {(x.lugar || x.refeicao) && <IconButton label={`Tirar ${x.titulo} do roteiro`} className="-mt-2 shrink-0" onClick={() => tirar(x.titulo)}><X aria-hidden /></IconButton>}
                      </li>
                    ))}
                    {d.local > 0 && <li className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground"><IconeLocal meio={e.meio} />{e.meio === 'carro' ? 'Gasolina' : 'Uber'} do dia: {reais(d.local)}, cerca de {Math.round(d.km)} km</li>}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            </li>
          ))}
        </ol>
        {!!e.tirados?.length && <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">Vocês tiraram: {e.tirados.join(', ')}.<Button variant="outline" size="sm" className="min-h-11 md:min-h-8" onClick={() => setE({ ...e, tirados: [] })}><Undo2 aria-hidden />Colocar de volta</Button></p>}
      </section>

      </div>

      <Card data-testid="media-viagem" className="@container @[44rem]/detalhe:sticky @[44rem]/detalhe:top-24 @[44rem]/detalhe:max-h-[calc(100dvh-7rem)] @[44rem]/detalhe:overflow-y-auto">
        <CardContent className="grid gap-6">
          <div className="grid content-start gap-5">
            <div>
              <h3 className="text-lg font-semibold">Média da viagem</h3>
              <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums" aria-live="polite">{reais(p.custos.total)}</p>
              <p className="mt-1 text-sm text-muted-foreground">para o casal, com tudo</p>
            </div>
            <div className="grid grid-cols-2 items-end gap-4">
              {campo('sim-comida', 'Comida por dia', e.comida, (comida) => setE({ ...e, comida }))}
              {campo('sim-passeios', 'Passeios', p.custos.passeios, (passeios) => setE({ ...e, passeios }))}
            </div>
            <div className="grid gap-2"><Label htmlFor="sim-ida">Data de ida</Label><DatePicker id="sim-ida" valor={ida} aoMudar={(d) => d && aoMudarIda(d)} desde={hojeISO()} /></div>
          </div>
          <div className="grid content-between gap-5">
            <dl className="divide-y">
              {linhas.map((l) => <div key={l.rotulo} className="flex items-center gap-3 py-2 text-sm first:pt-0 @sm:py-3"><dt className="flex min-w-0 flex-1 items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">{l.icone}</span>{l.rotulo}</dt><dd className="font-medium tabular-nums">{reais(l.valor)}</dd></div>)}
            </dl>
            <div className="grid gap-2">
              <Button className="min-h-11" onClick={() => {
                const id = criarViagem(destino, e, p, { transporte: endereco(linkTransporte) || linksDeTransporte(e.meio, lugar, p.inicio, p.checkout, { origem: guia?.origemAerea, destino: guia?.aeroporto })[0].url, hospedagem: endereco(linkHospedagem) || linksDeHospedagem(lugar, p.checkin, p.checkout)[0].url })
                toast.success('Viagem criada com roteiro, orçamento e meta.')
                navegar(`/viagens/${id}`)
                scrollTo({ top: 0 })
              }}>Criar viagem com esta opção</Button>
              <p className="text-sm text-muted-foreground @[44rem]/detalhe:hidden">Cria a viagem com o roteiro, os orçamentos e a meta. Dá para mudar tudo depois.</p>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div></div>
  )
}
