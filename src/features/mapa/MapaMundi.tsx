import { geoPath, type GeoPath, type GeoPermissibleObjects } from 'd3-geo'
import { select } from 'd3-selection'
import 'd3-transition'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior } from 'd3-zoom'
import { Minus, Plus, RotateCcw } from 'lucide-react'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { IconButton } from '@/components/IconButton'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Lugar } from '@/lib/countries'
import { carregarEstados, type EstadoGeo } from '@/lib/estados'
import { carregarPaises, coordenadasValidas, type PaisGeo } from '@/lib/mundo'
import { ComPreview } from './PreviewLugar'
import { criarProjecao, type Zoom } from './projecao'

type Props = {
  lugares: Lugar[]
  /** País realçado (passar o mouse na lista ou no marcador). */
  destaque: string | null
  /** País selecionado: o mapa dá zoom nele. */
  selecionado: string | null
  aoDestacar: (code: string | null) => void
  aoSelecionar: (code: string | null) => void
}

/** Os países ficam num componente à parte: só redesenham quando o realce muda, não a cada passo do zoom. */
const Paises = memo(function Paises({ paises, caminho, visitados, realce }: { paises: PaisGeo[]; caminho: GeoPath; visitados: Set<string>; realce: string | null }) {
  return (
    <>
      {paises.map((p, i) => {
        const visitado = !!p.alfa2 && visitados.has(p.alfa2)
        const forte = visitado && p.alfa2 === realce
        return <path key={`${p.alfa2 ?? "x"}-${i}`} data-pais={p.alfa2 ?? undefined} d={caminho(p as GeoPermissibleObjects) ?? undefined} className={forte ? 'fill-map-visited-hover' : visitado ? 'fill-map-visited' : 'fill-map-land'} stroke="var(--map-border)" strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      })}
    </>
  )
})

export function MapaMundi({ lugares, destaque, selecionado, aoDestacar, aoSelecionar }: Props) {
  const caixa = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const comportamento = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null)
  const [tam, setTam] = useState({ w: 0, h: 0 })
  const [z, setZ] = useState<Zoom>({ x: 0, y: 0, k: 1 })
  const [paises, setPaises] = useState<PaisGeo[]>([])
  const [estados, setEstados] = useState<EstadoGeo[] | null>(null)

  useEffect(() => { void carregarPaises('50m').then(setPaises) }, [])
  // As divisões dos estados (~30 KB) só são baixadas na primeira vez que o mapa é aproximado.
  const aproximado = z.k >= 1.8
  useEffect(() => { if (aproximado) void carregarEstados().then(setEstados) }, [aproximado])
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setTam({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }))
    ro.observe(caixa.current!)
    return () => ro.disconnect()
  }, [])

  // A mesma projeção serve para a terra e para os marcadores
  const proj = useMemo(() => criarProjecao(tam.w, tam.h), [tam])
  const caminho = useMemo(() => geoPath(proj), [proj])
  const estadosD = useMemo(() => (estados ?? []).map((e) => ({ sigla: e.properties.sigla, nome: e.properties.nome, d: caminho(e) ?? '', centro: caminho.centroid(e) })), [estados, caminho])
  const dBrasil = useMemo(() => { const br = paises.find((p) => p.alfa2 === 'BR'); return br ? (caminho(br as GeoPermissibleObjects) ?? '') : '' }, [paises, caminho])
  const visitados = useMemo(() => new Set(lugares.map((l) => l.code)), [lugares])

  // Zoom por roda, pinça e arrastar, com limites
  useEffect(() => {
    if (!tam.w) return
    const comp = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 40])
      .extent([[0, 0], [tam.w, tam.h]])
      .translateExtent([[0, 0], [tam.w, tam.h]])
      .on('zoom', (e: D3ZoomEvent<SVGSVGElement, unknown>) => setZ({ x: e.transform.x, y: e.transform.y, k: e.transform.k }))
    comportamento.current = comp
    const sel = select(svg.current!)
    sel.call(comp).on('dblclick.zoom', null)
    return () => { sel.on('.zoom', null) }
  }, [tam])

  // Vista inicial: em tela alta (celular) o mundo ficaria pequeno no meio do oceano; começa aproximado, centrado nos lugares visitados
  const vistaInicial = useMemo(() => {
    if (!tam.w) return zoomIdentity
    const alto = tam.h > tam.w * 1.1
    if (!alto) return zoomIdentity
    const pts = lugares.map((l) => (coordenadasValidas(l.latitude, l.longitude) ? proj([l.longitude, l.latitude]) : null)).filter((p): p is [number, number] => !!p)
    const k = Math.min(2.6, Math.max(1.6, (tam.h / (tam.w / 1.97)) * 0.55))
    const cx = pts.length ? pts.reduce((s, p) => s + p[0], 0) / pts.length : tam.w / 2
    const cy = pts.length ? pts.reduce((s, p) => s + p[1], 0) / pts.length : tam.h / 2
    const x = Math.min(0, Math.max(tam.w - tam.w * k, tam.w / 2 - cx * k))
    const y = Math.min(0, Math.max(tam.h - tam.h * k, tam.h / 2 - cy * k))
    return zoomIdentity.translate(x, y).scale(k)
  }, [tam, lugares, proj])
  const iniciou = useRef(false)
  useEffect(() => {
    const c = comportamento.current
    if (iniciou.current || !c || !tam.w || !paises.length) return
    iniciou.current = true
    select(svg.current!).call(c.transform, vistaInicial)
  }, [tam, paises.length, vistaInicial])

  const aproximar = (fator: number) => { const c = comportamento.current; if (c) select(svg.current!).transition().duration(250).call(c.scaleBy, fator) }
  const restaurar = useCallback(() => { const c = comportamento.current; if (c) select(svg.current!).transition().duration(500).call(c.transform, vistaInicial) }, [vistaInicial])

  // Selecionar um país: aproxima dos lugares dele
  useEffect(() => {
    const c = comportamento.current
    if (!c || !tam.w) return
    if (!selecionado) return void restaurar()
    const pts = lugares.filter((l) => l.code === selecionado && coordenadasValidas(l.latitude, l.longitude)).map((l) => proj([l.longitude, l.latitude])).filter((p): p is [number, number] => !!p)
    if (!pts.length) return
    const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1])
    const bw = Math.max(...xs) - Math.min(...xs); const bh = Math.max(...ys) - Math.min(...ys)
    const k = Math.min(8, Math.max(3.5, 0.55 / Math.max(bw / tam.w, bh / tam.h, 0.0001)))
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    select(svg.current!).transition().duration(700).call(c.transform, zoomIdentity.translate(tam.w / 2 - cx * k, tam.h / 2 - cy * k).scale(k))
  }, [selecionado, tam.w, tam.h, proj, lugares, restaurar])

  function teclado(e: React.KeyboardEvent) {
    const c = comportamento.current
    if (!c || (e.target as Element).closest('[role=button]')) return
    if (e.key === '+' || e.key === '=') aproximar(1.6)
    else if (e.key === '-' || e.key === '_') aproximar(1 / 1.6)
    else if (e.key === '0') restaurar()
    else if (e.key.startsWith('Arrow')) {
      const dx = e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0
      const dy = e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0
      c.translateBy(select(svg.current!), dx / z.k, dy / z.k)
    } else return
    e.preventDefault()
  }

  const realce = destaque ?? selecionado
  return (
    <div
      ref={caixa}
      role="group"
      aria-label="Mapa de viagens. Use + e − para aproximar, as setas para mover e 0 para restaurar. A lista ao lado traz as mesmas informações."
      tabIndex={0}
      onKeyDown={teclado}
      data-zoom={z.k.toFixed(2)}
      className="absolute inset-0 touch-none overflow-hidden bg-map-ocean select-none focus-visible:outline-offset-[-2px]"
    >
      {!paises.length && <Skeleton className="absolute inset-0 rounded-none" />}
      {tam.w > 0 && paises.length > 0 && (
        <svg ref={svg} width={tam.w} height={tam.h} viewBox={`0 0 ${tam.w} ${tam.h}`} className="absolute inset-0 cursor-grab active:cursor-grabbing" role="presentation">
          {/* Terra e marcadores no MESMO grupo: compartilham a projeção e o zoom, então o marcador nunca sai da cidade */}
          <g transform={`translate(${z.x} ${z.y}) scale(${z.k})`}>
            <Paises paises={paises} caminho={caminho} visitados={visitados} realce={realce} />
            {/* Estados do Brasil: linhas finas, recortadas pelo contorno do país; ficam mais visíveis com o zoom, e a sigla aparece de perto */}
            {estadosD.length > 0 && dBrasil && (
              <g data-camada="estados" clipPath="url(#recorte-br)" opacity={Math.min(0.9, 0.3 + z.k * 0.12)}>
                <defs><clipPath id="recorte-br"><path d={dBrasil} /></clipPath></defs>
                {estadosD.map((e) => (
                  <Tooltip key={e.sigla}>
                    <TooltipTrigger asChild><path data-estado={e.sigla} d={e.d} fill="transparent" stroke="var(--muted-foreground)" strokeWidth={0.7} vectorEffect="non-scaling-stroke" /></TooltipTrigger>
                    <TooltipContent>{e.nome}</TooltipContent>
                  </Tooltip>
                ))}
                {z.k >= 5 && estadosD.map((e) => Number.isFinite(e.centro[0]) && (
                  <text key={`s-${e.sigla}`} transform={`translate(${e.centro[0]} ${e.centro[1]}) scale(${1 / z.k})`} textAnchor="middle" fontSize={11} fontWeight={600} className="pointer-events-none fill-muted-foreground" stroke="var(--map-land)" strokeWidth={3} paintOrder="stroke" aria-hidden>{e.sigla}</text>
                ))}
              </g>
            )}
            {lugares.map((l) => {
              const p = coordenadasValidas(l.latitude, l.longitude) ? proj([l.longitude, l.latitude]) : null
              if (!p) return null
              const ativo = realce === l.code
              const r = 5 + Math.min(l.viagens, 6)
              return (
                <ComPreview key={l.chave} filtro={{ lugar: l.chave }} titulo={l.place} code={l.code}>
                <g data-lugar={l.chave} data-pais={l.code} transform={`translate(${p[0]} ${p[1]}) scale(${1 / z.k})`} role="button" tabIndex={0} aria-label={`${l.place}: ${l.viagens} ${l.viagens === 1 ? 'viagem' : 'viagens'}`}
                  className="group/m cursor-pointer outline-none"
                  onPointerEnter={() => aoDestacar(l.code)} onPointerLeave={() => aoDestacar(null)} onFocus={() => aoDestacar(l.code)} onBlur={() => aoDestacar(null)}
                  onClick={() => aoSelecionar(selecionado === l.code ? null : l.code)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoSelecionar(selecionado === l.code ? null : l.code) } }}>
                  <circle r={r + (ativo ? 12 : 8)} className="fill-marker transition-all" opacity={0.3} />
                  <circle r={r + 5} className="fill-none stroke-foreground opacity-0 group-focus-visible/m:opacity-100" strokeWidth={2} />
                  <circle data-centro r={r} className="fill-marker stroke-marker-outline" strokeWidth={2} />
                  {z.k >= 4 && <text x={r + 8} y={4} fontSize={12} fontWeight={600} className="pointer-events-none fill-foreground" stroke="var(--map-ocean)" strokeWidth={3} paintOrder="stroke" aria-hidden>{l.place}</text>}
                </g>
                </ComPreview>
              )
            })}
          </g>
        </svg>
      )}

      <div className="absolute top-3 right-3 flex flex-col gap-2">
        <IconButton label="Aproximar" variant="outline" className="size-11 bg-card shadow-sm md:size-9" onClick={() => aproximar(1.6)}><Plus aria-hidden /></IconButton>
        <IconButton label="Afastar" variant="outline" className="size-11 bg-card shadow-sm md:size-9" onClick={() => aproximar(1 / 1.6)}><Minus aria-hidden /></IconButton>
        <IconButton label="Restaurar visão geral" variant="outline" className="size-11 bg-card shadow-sm md:size-9" onClick={() => (aoSelecionar(null), restaurar())}><RotateCcw aria-hidden /></IconButton>
      </div>
      <p className="pointer-events-none absolute bottom-1.5 left-3 flex items-center gap-1.5 rounded bg-map-ocean/80 px-1.5 text-xs text-muted-foreground">
        <span className="inline-block size-2.5 rounded-full border-2 border-marker-outline bg-marker" aria-hidden />Lugar visitado
      </p>
      <p className="pointer-events-none absolute right-3 bottom-1.5 rounded bg-map-ocean/80 px-1.5 text-xs text-muted-foreground">Cartografia: Natural Earth</p>
    </div>
  )
}
