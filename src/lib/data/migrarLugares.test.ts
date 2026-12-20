import { describe, expect, it } from 'vitest'
import type { Topology } from 'topojson-specification'
import estadosTopo from '@/data/estados-br.json'
import { converterEstados, estadoDoPonto } from '../estados'
import { planejarLugar } from './migrarLugares'

const estados = converterEstados(estadosTopo as unknown as Topology)
const sigla = (la: number, lo: number) => estadoDoPonto(estados, la, lo)?.properties.sigla ?? null

describe('planejarLugar (nomes e UF dos destinos do Brasil)', () => {
  it('Curitiba sem estado vira Curitiba, PR (pelo catálogo)', () => {
    expect(planejarLugar({ place: 'Curitiba', country_code: 'BR', state_code: null, latitude: -25.43, longitude: -49.27 })).toEqual({ place: 'Curitiba', state_code: 'PR' })
  })
  it('São Luís (Maranhão) vira São Luís, MA', () => {
    expect(planejarLugar({ place: 'São Luís (Maranhão)', country_code: 'BR', state_code: null, latitude: -2.53, longitude: -44.3 })).toEqual({ place: 'São Luís', state_code: 'MA' })
    expect(planejarLugar({ place: 'São Luís (Maranhão)', country_code: 'BR', state_code: 'MA', latitude: null, longitude: null })).toEqual({ place: 'São Luís', state_code: 'MA' })
  })
  it('lugar fora do catálogo usa o polígono dos estados nas coordenadas', () => {
    expect(planejarLugar({ place: 'Cidadezinha', country_code: 'BR', state_code: null, latitude: -29.7, longitude: -53.8, coords_ok: true }, sigla)).toEqual({ place: 'Cidadezinha', state_code: 'RS' })
    expect(planejarLugar({ place: 'Cidadezinha', country_code: 'BR', state_code: null, latitude: -29.7, longitude: -53.8, coords_ok: false }, sigla).state_code).toBeNull()
  })
  it('não mexe no que já está certo nem fora do Brasil', () => {
    expect(planejarLugar({ place: 'Paraty', country_code: 'BR', state_code: 'RJ', latitude: -23.22, longitude: -44.71 })).toEqual({ place: 'Paraty', state_code: 'RJ' })
    expect(planejarLugar({ place: 'Santiago', country_code: 'CL', state_code: null, latitude: -33.45, longitude: -70.67 })).toEqual({ place: 'Santiago', state_code: null })
  })
})
