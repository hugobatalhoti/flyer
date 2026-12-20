import { describe, expect, it } from 'vitest'
import { categoriasCusto, linhasNaViagem, paraCasal, resolverTotal, textoPorDia, totalDaMeta, totalNaViagem } from './metaCustos'

describe('gastos previstos na meta', () => {
  it('categorias e valores prontos', () => {
    expect(categoriasCusto.map((c) => c.rotulo)).toEqual(['Alimentação', 'Transporte local', 'Passeios e ingressos', 'Lembrancinhas e compras', 'Outros'])
    expect(categoriasCusto[0].opcoes).toEqual([80, 120, 160, 200, 300, 400])
    expect(categoriasCusto[2].opcoes).toEqual([0, 100, 200, 400, 600, 1000])
  })
  it('por dia multiplica pelos dias e totais ficam como estão', () => {
    expect(totalNaViagem({ alimentacao: 160, transporte: 40, passeios: 200, compras: 100, outros: 0 }, 4)).toBe(640 + 160 + 200 + 100)
  })
  it('texto "R$ 160 x 4 dias = R$ 640"', () => expect(textoPorDia(160, 4).replace(/\u00a0/g, ' ')).toBe('R$ 160,00 x 4 dias = R$ 640,00'))
  it('meta = antes da viagem + estimativas', () => expect(totalDaMeta(1162, { alimentacao: 160 }, 4)).toBe(1162 + 640))
  it('meta sem estimativas continua igual (Curitiba)', () => expect(totalDaMeta(1162, {}, 4)).toBe(1162))
  it('por pessoa vale o dobro', () => { expect(paraCasal(80, true)).toBe(160); expect(paraCasal(80, false)).toBe(80) })
  it('"Usar valor calculado": manual vale; sem manual volta à soma', () => {
    expect(resolverTotal(1802, 2000)).toEqual({ total: 2000, manual: true })
    expect(resolverTotal(1802, null)).toEqual({ total: 1802, manual: false })
    expect(resolverTotal(1802, 1802)).toEqual({ total: 1802, manual: false })
  })
  it('linhas só com valor', () => expect(linhasNaViagem({ alimentacao: 100, passeios: 0 }, 3).map((l) => [l.rotulo, l.valor])).toEqual([['Alimentação', 300]]))
})
