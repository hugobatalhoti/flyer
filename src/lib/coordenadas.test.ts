import { describe, expect, it } from 'vitest'
import type { Topology } from 'topojson-specification'
import paisesTopo from 'world-atlas/countries-50m.json'
import { centroDe, converterPaises, coordenadasDoPais, pontoNoPais } from './mundo'
import { destinosIniciais } from './data/seed'

const paises = converterPaises(paisesTopo as unknown as Topology)

describe('coordenadas validadas contra o país', () => {
  it('Foz do Iguaçu (-25,55; -54,58) está no Brasil; um ponto no Atlântico não', () => {
    expect(pontoNoPais(paises, 'BR', -25.55, -54.58)).toBe(true)
    expect(pontoNoPais(paises, 'BR', -25.55, -20)).toBe(false)
  })
  it('coordenada dentro do país é mantida', () => {
    expect(coordenadasDoPais(paises, 'BR', -25.55, -54.58)).toEqual({ latitude: -25.55, longitude: -54.58, corrigida: false })
  })
  it('coordenada fora do país é rejeitada e vira o centro do país', () => {
    const r = coordenadasDoPais(paises, 'BR', -25.55, -20)!
    expect(r.corrigida).toBe(true)
    expect(pontoNoPais(paises, 'BR', r.latitude, r.longitude)).toBe(true)
  })
  it('lat/lon trocadas (erro comum) também são rejeitadas', () => {
    expect(coordenadasDoPais(paises, 'BR', -54.58, -25.55)!.corrigida).toBe(true)
  })
  it('sem coordenadas, usa o centro do país', () => {
    const c = centroDe(paises, 'PT')!
    expect(coordenadasDoPais(paises, 'PT', null, null)).toMatchObject({ latitude: c[0], longitude: c[1], corrigida: true })
  })
  it('todas as coordenadas dos destinos iniciais caem dentro do próprio país', () => {
    for (const d of destinosIniciais) {
      if (d.latitude == null || d.longitude == null) continue
      expect(pontoNoPais(paises, d.country_code, d.latitude, d.longitude), `${d.place} (${d.country_code})`).toBe(true)
    }
  })
})
