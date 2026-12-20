import { describe, expect, it } from 'vitest'
import { contraste, cores, corDoTexto, listaCores, textoDaCapa } from './cores'

describe('cores das lombadas', () => {
  it('o texto automático tem contraste mínimo de 4,5:1 em todas as cores (inclusive as antigas)', () => {
    for (const c of Object.keys(cores) as (keyof typeof cores)[]) expect(contraste(cores[c].base, textoDaCapa(c)), c).toBeGreaterThanOrEqual(4.5)
  })
  it('escolhe texto escuro em fundo claro e claro em fundo escuro', () => {
    expect(corDoTexto('#fafafa')).toBe('#18181b')
    expect(corDoTexto('#0a0a0a')).toBe('#fafafa')
  })
  it('oferece as dez cores novas, sem marrom', () => {
    expect(listaCores).toHaveLength(10)
    expect(listaCores).toEqual(expect.arrayContaining(['branco', 'cinza_claro', 'cinza', 'grafite', 'preto', 'aqua', 'azul_acinzentado', 'verde_salvia', 'rosa_antigo', 'lilas']))
    expect(listaCores).not.toContain('mostarda')
  })
})
