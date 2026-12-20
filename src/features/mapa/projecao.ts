import { geoContains, geoNaturalEarth1, type GeoProjection } from 'd3-geo'
import type { PaisGeo } from '@/lib/mundo'

export type Zoom = { x: number; y: number; k: number }

/** A mesma projeção desenha a terra e posiciona os marcadores. */
export function criarProjecao(w: number, h: number): GeoProjection {
  return geoNaturalEarth1().fitExtent([[6, 6], [Math.max(7, w - 6), Math.max(7, h - 6)]], { type: 'Sphere' })
}

/** Posição de um lugar na tela: projeta como [longitude, latitude] e aplica o MESMO zoom da terra. */
export function posicaoNaTela(proj: GeoProjection, lat: number, lon: number, z: Zoom): [number, number] | null {
  const p = proj([lon, lat])
  return p ? [p[0] * z.k + z.x, p[1] * z.k + z.y] : null
}

/** Caminho inverso: da tela para [latitude, longitude]. */
export function lugarNaTela(proj: GeoProjection, tela: [number, number], z: Zoom): [number, number] | null {
  const g = proj.invert?.([(tela[0] - z.x) / z.k, (tela[1] - z.y) / z.k])
  return g ? [g[1], g[0]] : null
}

export const paisDoPonto = (paises: PaisGeo[], lat: number, lon: number) => paises.find((p) => geoContains(p, [lon, lat]))
