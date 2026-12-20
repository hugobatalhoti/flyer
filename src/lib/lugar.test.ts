import { describe, expect, it } from 'vitest'
import { capitalizar, formatPlace, limparNomeDoLugar } from './lugar'

describe('formatPlace', () => {
  it('Cidade, UF quando há estado', () => {
    expect(formatPlace('Paraty', 'RJ')).toBe('Paraty, RJ')
    expect(formatPlace('Curitiba', 'PR')).toBe('Curitiba, PR')
  })
  it('só o nome quando não há estado (fora do Brasil)', () => {
    expect(formatPlace('Santiago')).toBe('Santiago')
    expect(formatPlace('Santiago', null)).toBe('Santiago')
    expect(formatPlace('Santiago', '')).toBe('Santiago')
  })
  it('remove sufixos entre parênteses', () => {
    expect(formatPlace('São Luís (Maranhão)', 'MA')).toBe('São Luís, MA')
    expect(formatPlace('Ilhas Canárias (Tenerife)')).toBe('Ilhas Canárias')
    expect(limparNomeDoLugar('  Pantanal   (Corumbá) ')).toBe('Pantanal')
  })
  it('mantém acentos e põe a sigla em maiúsculas', () => {
    expect(formatPlace('Balneário Camboriú', 'sc')).toBe('Balneário Camboriú, SC')
    expect(formatPlace('Alto Paraíso de Goiás', 'GO')).toBe('Alto Paraíso de Goiás, GO')
  })
  it('capitalizar só a primeira letra', () => {
    expect(capitalizar('junho')).toBe('Junho')
    expect(capitalizar('junho a agosto')).toBe('Junho a agosto')
    expect(capitalizar('')).toBe('')
  })
})
