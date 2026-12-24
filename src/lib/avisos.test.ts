import { describe, expect, it } from 'vitest'
import * as a from './avisos'

const gasto = { oQue: 'Jantar no restaurante italiano', valor: 1234.56, moeda: 'BRL' as const, suaParte: 617.28, vocePagou: false }
const v = { nome: 'Viagem de aniversário para São Luís', inicio: '2027-03-26', fim: '2027-04-02' }
const limpo = (t: string) => t.replace(/\s/g, ' ')

describe('textos das notificações', () => {
  it('título e mensagem cabem em uma linha cada, mesmo com nomes longos', () => {
    const meta = { valor: 1234.56, meta: `Viagem: ${v.nome}`, guardado: 2500, alvo: 14222 }
    const todos = [
      a.avisoDeGasto('Cecília', gasto), a.avisoDeAcerto({ devedor: 'Cecília', valor: 1234.56, resta: 1234.56 }),
      a.avisoDeValorGuardado('Cecília', meta), a.avisoDeValorGuardado('Cecília', { ...meta, seu: true }), a.avisoDeViagemNova('Cecília', v),
      a.avisoDeViagemAlterada('Cecília', { ...v, mudouData: true }), a.avisoDeViagemAlterada('Cecília', { ...v, mudouData: false }),
      a.avisoDeFotos('Cecília', 120, v.nome), a.avisoDeHistoria('Cecília', v.nome), a.avisoDeLivro('Cecília', v.nome),
      ...[30, 15, 7, 1].map((d) => a.avisoDeContagem(d, d, v.nome)), a.avisoDoMes('2027-02', 192.75, v.nome, true), a.avisoDoMes('2027-02', 192.75, v.nome, false),
    ]
    for (const x of todos) { expect(x.titulo.length, x.titulo).toBeLessThanOrEqual(30); expect(x.mensagem.length, x.mensagem).toBeLessThanOrEqual(44) }
  })
  it('continua dizendo o que importa', () => {
    const g = { ...gasto, oQue: 'Jantar', valor: 120, suaParte: 50 }
    expect(limpo(a.avisoDeGasto('Cecília', g).mensagem)).toBe('Jantar, R$ 120. Sua parte: R$ 50')
    expect(limpo(a.avisoDeGasto('Cecília', { ...g, vocePagou: true }).mensagem)).toBe('Jantar, R$ 120. Cecília deve R$ 70')
    expect(limpo(a.avisoDeValorGuardado('Hugo', { valor: 500, meta: 'Viagem: Bariloche', guardado: 500, alvo: 14222 }).mensagem)).toBe('Bariloche: R$ 500 de R$ 14.222')
    expect(limpo(a.avisoDoMes('2026-12', 192.75, 'Viagem: Curitiba', true).mensagem)).toBe('Sua parte: R$ 192,75 para Curitiba')
  })
  it('o botão diz o que abre', () => {
    expect(['/destinos/1?aba=passagens', '/viagens/1?aba=gastos', '/viagens/1', '/recordacoes/1', '/acerto', '/metas', null].map(a.acaoDoAviso)).toEqual(['Ver passagem', 'Ver gasto', 'Ver viagem', 'Abrir livro', 'Ver acerto', 'Ver meta', null])
  })
})
