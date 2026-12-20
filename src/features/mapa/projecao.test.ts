import { describe, expect, it } from 'vitest'
import { geoContains } from 'd3-geo'
import paisesTopo from 'world-atlas/countries-50m.json'
import type { Topology } from 'topojson-specification'
import { coordenadasValidas, converterPaises } from '@/lib/mundo'
import { destinosIniciais } from '@/lib/data/seed'
import { criarProjecao, lugarNaTela, paisDoPonto, posicaoNaTela } from './projecao'

const paises = converterPaises(paisesTopo as unknown as Topology)
const FOZ = { lat: -25.55, lon: -54.58 }

describe('mapa: posição dos marcadores', () => {
  it('Foz do Iguaçu cai dentro do polígono do Brasil', () => {
    const brasil = paises.find((p) => p.alfa2 === 'BR')!
    expect(geoContains(brasil, [FOZ.lon, FOZ.lat])).toBe(true)
    expect(paisDoPonto(paises, FOZ.lat, FOZ.lon)?.alfa2).toBe('BR')
  })
  it('o marcador continua sobre o mesmo lugar em vários níveis de zoom', () => {
    const proj = criarProjecao(900, 450)
    for (const k of [1, 2, 6, 15, 40]) {
      const z = { k, x: -300 * k + 450, y: -200 * k + 225 }
      const tela = posicaoNaTela(proj, FOZ.lat, FOZ.lon, z)!
      const volta = lugarNaTela(proj, tela, z)!
      expect(volta[0]).toBeCloseTo(FOZ.lat, 4)
      expect(volta[1]).toBeCloseTo(FOZ.lon, 4)
    }
  })
  it('terra e marcador usam a mesma transformação: o ponto projetado acompanha o zoom da terra', () => {
    const proj = criarProjecao(900, 450)
    const base = proj([FOZ.lon, FOZ.lat])!
    const z = { k: 8, x: -1000, y: -500 }
    expect(posicaoNaTela(proj, FOZ.lat, FOZ.lon, z)).toEqual([base[0] * 8 - 1000, base[1] * 8 - 500])
  })
  it('longitude e latitude não estão trocadas: trocar as duas tira o ponto do Brasil', () => {
    expect(paisDoPonto(paises, FOZ.lon, FOZ.lat)?.alfa2).not.toBe('BR')
  })
  it('os destinos salvos têm coordenadas válidas e caem no país indicado', () => {
    for (const d of destinosIniciais) {
      expect(coordenadasValidas(d.latitude, d.longitude)).toBe(true)
      expect(paisDoPonto(paises, d.latitude!, d.longitude!)?.alfa2).toBe(d.country_code)
    }
  })
  it('valida os limites de latitude e longitude', () => {
    expect(coordenadasValidas(-90, 180)).toBe(true)
    expect(coordenadasValidas(90.1, 0)).toBe(false)
    expect(coordenadasValidas(0, -180.5)).toBe(false)
    expect(coordenadasValidas(null, 10)).toBe(false)
    expect(coordenadasValidas(Number.NaN, 10)).toBe(false)
  })
})
