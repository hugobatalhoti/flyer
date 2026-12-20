// Divisões dos estados do Brasil (IBGE, malha em qualidade mínima, ~30 KB). Carregado só quando o mapa é aproximado.
import { geoContains } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'

export type EstadoGeo = Feature<Geometry, { sigla: string; nome: string }>

export const converterEstados = (topo: Topology): EstadoGeo[] =>
  (feature(topo, topo.objects.estados as GeometryCollection) as FeatureCollection<Geometry, { sigla: string; nome: string }>).features

let cache: Promise<EstadoGeo[]> | null = null
export const carregarEstados = () => (cache ??= import('@/data/estados-br.json').then((m) => converterEstados(m.default as unknown as Topology)))

/** Estado que contém o ponto (ou null). */
export const estadoDoPonto = (estados: EstadoGeo[], lat: number, lon: number) => estados.find((e) => geoContains(e, [lon, lat])) ?? null
