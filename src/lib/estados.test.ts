import { describe, expect, it } from 'vitest'
import type { Topology } from 'topojson-specification'
import estadosTopo from '@/data/estados-br.json'
import { criarProjecao, lugarNaTela, posicaoNaTela } from '@/features/mapa/projecao'
import { converterEstados, estadoDoPonto } from './estados'

const estados = converterEstados(estadosTopo as unknown as Topology)

describe('estados do Brasil', () => {
  it('traz os 27 estados com sigla e nome', () => {
    expect(estados).toHaveLength(27)
    expect(estados.every((e) => e.properties?.sigla?.length === 2 && e.properties.nome)).toBe(true)
  })
  it('Foz do Iguaçu (-25,55; -54,58) cai dentro do polígono do Paraná', () => {
    expect(estadoDoPonto(estados, -25.55, -54.58)?.properties.sigla).toBe('PR')
  })
  it('outras cidades caem no estado certo', () => {
    expect(estadoDoPonto(estados, -22.91, -43.2)?.properties.sigla).toBe('RJ')
    expect(estadoDoPonto(estados, -23.55, -46.63)?.properties.sigla).toBe('SP')
    expect(estadoDoPonto(estados, -29.38, -50.87)?.properties.sigla).toBe('RS')
    expect(estadoDoPonto(estados, -21.12, -56.48)?.properties.sigla).toBe('MS')
  })
  it('o ponto de Foz continua no Paraná em vários níveis de zoom', () => {
    const proj = criarProjecao(900, 450)
    for (const k of [1, 2, 4, 8, 16, 32]) {
      const base = proj([-54.58, -25.55])!
      // zoom centrado no ponto (como ao selecionar o país) e com deslocamento qualquer
      for (const z of [{ x: 450 - base[0] * k, y: 225 - base[1] * k, k }, { x: -37 * k, y: -11 * k, k }]) {
        const tela = posicaoNaTela(proj, -25.55, -54.58, z)!
        const volta = lugarNaTela(proj, tela, z)!
        expect(estadoDoPonto(estados, volta[0], volta[1])?.properties.sigla, `k=${k}`).toBe('PR')
      }
    }
  })
})
