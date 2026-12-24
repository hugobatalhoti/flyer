import { describe, expect, it } from 'vitest'
import * as a from './avisos'

const gasto = { oQue: 'Jantar', valor: 120, moeda: 'BRL' as const, viagem: 'Curitiba', suaParte: 50, vocePagou: false }
const v = { nome: 'Curitiba', inicio: '2027-03-26', fim: '2027-03-29' }
const limpo = (t: string) => t.replace(/\s/g, ' ')

describe('textos das notificações', () => {
  it('o título cabe em uma linha no celular', () => {
    const todos = [
      a.avisoDeGasto('Cecília', gasto), a.avisoDeAcerto({ devedor: 'Hugo', credor: 'Cecília', valor: 9, resta: 0 }),
      a.avisoDeValorGuardado('Cecília', { valor: 1, meta: 'x', guardado: 1, alvo: 2 }), a.avisoDeValorGuardado('Cecília', { valor: 1, meta: 'x', guardado: 1, alvo: 2, seu: true }),
      a.avisoDeViagemNova('Cecília', v), a.avisoDeViagemAlterada('Cecília', { ...v, mudouData: true }), a.avisoDeFotos('Cecília', 120, 'x'), a.avisoDeHistoria('Cecília', 'x'), a.avisoDeLivro('Cecília', 'x'),
      a.avisoDeContagem(30, 30, 'x', '2027-03-26'), a.avisoDeContagem(1, 1, 'x', '2027-03-26'), a.avisoDoMes('2027-02', 1, 'x', true), a.avisoDoMes('2027-02', 1, 'x', false),
      { titulo: 'Passagem no valor de vocês', mensagem: '' }, { titulo: 'Passagem abaixo do normal', mensagem: '' },
    ]
    for (const x of todos) expect(x.titulo.length, x.titulo).toBeLessThanOrEqual(30)
  })
  it('diz o que muda para quem recebe', () => {
    expect(limpo(a.avisoDeGasto('Cecília', gasto).mensagem)).toBe('Jantar: R$ 120,00 em Curitiba. Sua parte é R$ 50,00.')
    expect(limpo(a.avisoDeGasto('Cecília', { ...gasto, vocePagou: true }).mensagem)).toBe('Jantar: R$ 120,00 em Curitiba. Você pagou, e a parte de Cecília é R$ 70,00.')
    expect(limpo(a.avisoDeValorGuardado('Hugo', { valor: 500, meta: 'Viagem: Bariloche', guardado: 500, alvo: 14222 }).mensagem)).toBe('Mais R$ 500,00 para Bariloche. Vocês já têm R$ 500,00 de R$ 14.222,00.')
    expect(limpo(a.avisoDeAcerto({ devedor: 'Hugo', credor: 'Cecília', valor: 80, resta: 20 }).mensagem)).toContain('Ainda faltam R$ 20,00')
  })
  it('o botão diz o que abre', () => {
    expect(['/destinos/1?aba=passagens', '/viagens/1?aba=gastos', '/viagens/1', '/recordacoes/1', '/acerto', '/metas', null].map(a.acaoDoAviso)).toEqual(['Ver passagem', 'Ver gasto', 'Ver viagem', 'Abrir livro', 'Ver acerto', 'Ver meta', null])
  })
})
