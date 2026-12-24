import { describe, expect, it } from 'vitest'
import { AEROPORTOS, aeroportosPerto, costumaTerEscala, nomeDoAeroporto, ORIGENS } from './aeroportos'
import { guias } from './guias'

describe('aeroportos', () => {
  it('Maringá vem primeiro e São Paulo logo depois', () => expect(ORIGENS.slice(0, 2).map((x) => x.codigo)).toEqual(['MGF', 'GRU,CGH']))
  it('não repete código e conhece o aeroporto de cada guia', () => {
    expect(new Set(AEROPORTOS.map((x) => x.codigo)).size).toBe(AEROPORTOS.length)
    for (const g of guias) if (g.aeroporto) expect(AEROPORTOS.some((x) => x.codigo === g.aeroporto), g.lugar).toBe(true)
  })
  it('sugere o mais perto do destino', () => {
    expect(aeroportosPerto({ lat: -41.13, lng: -71.31 })[0].codigo).toBe('BRC')
    expect(aeroportosPerto({ lat: -33.45, lng: -70.66 })[0].codigo).toBe('SCL')
  })
  it('nomes e escala', () => {
    expect(nomeDoAeroporto('GRU,CGH')).toBe('São Paulo, qualquer aeroporto (GRU e CGH)')
    expect(nomeDoAeroporto('XYZ')).toBe('XYZ')
    expect(costumaTerEscala('MGF', 'SCL')).toBe(true)
    expect(costumaTerEscala('MGF', 'GRU')).toBe(false)
  })
})
