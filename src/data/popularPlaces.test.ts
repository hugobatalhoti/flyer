import { describe, expect, it } from 'vitest'
import type { Topology } from 'topojson-specification'
import paisesTopo from 'world-atlas/countries-50m.json'
import { acharLugar, ilhasForaDaMalha, lugaresDoPais, nomesDosEstados, paisesComSugestoes, popularPlaces } from './popularPlaces'
import { converterPaises, pontoNoPais } from '@/lib/mundo'
import { converterEstados, estadoDoPonto } from '@/lib/estados'
import estadosTopo from '@/data/estados-br.json'

const estados = converterEstados(estadosTopo as unknown as Topology)

const paises = converterPaises(paisesTopo as unknown as Topology)

describe('lugares populares', () => {
  it('cobre cerca de 30 países ou mais, cada um com 8 a 12 lugares', () => {
    expect(paisesComSugestoes.length).toBeGreaterThanOrEqual(30)
    for (const c of paisesComSugestoes.filter((x) => x !== 'BR')) { const n = lugaresDoPais(c).length; expect(n, c).toBeGreaterThanOrEqual(8); expect(n, c).toBeLessThanOrEqual(12) }
  })
  it('todos os países têm código válido (existem no mapa-múndi)', () => {
    for (const c of paisesComSugestoes) expect(paises.some((p) => p.alfa2 === c), c).toBe(true)
  })
  it('cada lugar tem coordenadas dentro do polígono do próprio país', () => {
    const fora = popularPlaces.filter((p) => !ilhasForaDaMalha.includes(p.name)).filter((p) => !pontoNoPais(paises, p.country_code, p.latitude, p.longitude)).map((p) => `${p.name} (${p.country_code})`)
    expect(fora).toEqual([])
  })
  it('não há lugares duplicados dentro do mesmo país', () => {
    const vistos = new Set<string>(); const repetidos: string[] = []
    for (const p of popularPlaces) { const k = `${p.country_code}:${p.name.toLowerCase()}`; if (vistos.has(k)) repetidos.push(k); vistos.add(k) }
    expect(repetidos).toEqual([])
  })
  it('só os lugares do Brasil têm estado (UF)', () => {
    for (const p of popularPlaces) expect(p.state_code !== null, p.name).toBe(p.country_code === 'BR')
    expect(acharLugar('BR', 'paraty')?.state_code).toBe('RJ')
  })
  it('o Brasil tem cerca de 70 lugares, em ordem alfabética por estado', () => {
    const br = lugaresDoPais('BR')
    expect(br.length).toBeGreaterThanOrEqual(60)
    const nomes = br.map((p) => nomesDosEstados[p.state_code!])
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')))
  })
  it('cada cidade do Brasil está dentro do polígono do próprio estado', () => {
    const fora = lugaresDoPais('BR').filter((p) => !ilhasForaDaMalha.includes(p.name)).filter((p) => estadoDoPonto(estados, p.latitude, p.longitude)?.properties.sigla !== p.state_code).map((p) => `${p.name} (${p.state_code}) caiu em ${estadoDoPonto(estados, p.latitude, p.longitude)?.properties.sigla ?? 'lugar nenhum'}`)
    expect(fora).toEqual([])
  })
  it('nomes do Brasil são limpos (sem parênteses) e as siglas existem', () => {
    for (const p of lugaresDoPais('BR')) { expect(p.name, p.name).not.toMatch(/[()]/); expect(nomesDosEstados[p.state_code!], p.name).toBeTruthy() }
  })
  it('Foz do Iguaçu está no Paraná e fica ali', () => {
    expect(acharLugar('BR', 'Foz do Iguacu')).toMatchObject({ state_code: 'PR', latitude: -25.55, longitude: -54.58 })
  })
})
