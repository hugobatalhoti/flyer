import { describe, expect, it } from 'vitest'
import { resumoContagens, totalAdicionais, valorBase, itensVisiveis, proporcao, textoDiferenca, alternarEscolha, compararCategoria, migrarOrcamentoAntigo, noitesDaViagem, opcoesDisponiveis, previstoDaViagem, reconciliarSelecoes, totalCasal, fracaoEstrela } from './budgets'
import { adicionaisProntos, categoriasOrcamento, inclusoPassagemPorTipo, LIMITE_CHIPS, opcoesProntas, tiposPorCategoria } from './catalogos/orcamento'
import type { Budget, BudgetCustomOption } from './types'

const orc = (p: Partial<Budget>): Budget => ({
  id: 'x', created_at: '', updated_at: '', trip_id: 't', name: 'O', category: 'hospedagem', kind: 'Hotel', amount: 1000, currency: 'BRL', exchange_rate: 1, per_person: false,
  quality: null, link: '', includes: [], pros: [], cons: [], notes: '', chosen: false, extras: [], schedule: {}, ...p,
})
const custom = (p: Partial<BudgetCustomOption>): BudgetCustomOption => ({ id: 'c', created_at: '', updated_at: '', category: 'hospedagem', kind: null, field: 'includes', label: 'Churrasqueira', ...p })

describe('valor do orçamento', () => {
  it('por pessoa multiplica por 2 e moeda estrangeira usa a cotação', () => {
    expect(totalCasal(orc({ amount: 500, per_person: true }))).toBe(1000)
    expect(totalCasal(orc({ amount: 100, currency: 'USD', exchange_rate: 5.5 }))).toBe(550)
  })
  it('noites e dias', () => expect(noitesDaViagem('2026-12-12', '2026-12-26')).toBe(14))
})

describe('previsto da viagem = soma dos escolhidos', () => {
  it('soma hospedagem, passagem e todos os pacotes escolhidos', () => {
    const lista = [orc({ id: 'h', amount: 3000, chosen: true }), orc({ id: 'h2', amount: 100 }), orc({ id: 'p', category: 'passagem', amount: 2000, per_person: true, chosen: true }),
      orc({ id: 'k1', category: 'pacote', amount: 300, chosen: true }), orc({ id: 'k2', category: 'pacote', amount: 200, chosen: true }), orc({ id: 'k3', category: 'pacote', amount: 999 })]
    expect(previstoDaViagem(lista)).toBe(3000 + 4000 + 300 + 200)
  })
  it('em hospedagem e passagem só um é escolhido; em pacotes, vários', () => {
    const a = orc({ id: 'a', chosen: true }), b = orc({ id: 'b' })
    expect(alternarEscolha([a, b], b, true)).toEqual({ ligar: ['b'], desligar: ['a'] })
    const p1 = orc({ id: 'p1', category: 'pacote', chosen: true }), p2 = orc({ id: 'p2', category: 'pacote' })
    expect(alternarEscolha([p1, p2], p2, true)).toEqual({ ligar: ['p2'], desligar: [] })
  })
  it('remover a escolha é reversível', () => {
    const a = orc({ id: 'a', chosen: true })
    expect(alternarEscolha([a], a, false)).toEqual({ ligar: [], desligar: ['a'] })
  })
})

describe('cascata categoria → tipo → chips', () => {
  it('passagem mostra incluso só do tipo escolhido', () => {
    expect(opcoesProntas('includes', 'passagem', 'Avião')).toContain('Bagagem despachada')
    expect(opcoesProntas('includes', 'passagem', 'Ônibus')).not.toContain('Bagagem despachada')
    expect(opcoesProntas('includes', 'passagem', 'Trem')).toEqual(opcoesProntas('includes', 'passagem', 'Barco ou balsa'))
  })
  it('mantém o compatível, remove o incompatível e informa', () => {
    const r = reconciliarSelecoes({ includes: ['Café da manhã', 'Ar-condicionado'], pros: ['Boa avaliação'], cons: ['Quarto pequeno'] }, 'passagem', 'Ônibus', [])
    expect(r.mantidos.includes).toEqual(['Ar-condicionado']) // o ônibus também tem ar-condicionado
    expect(r.removidos).toEqual(expect.arrayContaining(['Café da manhã', 'Boa avaliação', 'Quarto pequeno']))
  })
  it('trocar o tipo da passagem remove o incluso que não existe no novo tipo', () => {
    const r = reconciliarSelecoes({ includes: ['Bagagem despachada', 'Ar-condicionado'], pros: [], cons: [] }, 'passagem', 'Ônibus', [])
    expect(r.mantidos.includes).toEqual(['Ar-condicionado'])
    expect(r.removidos).toEqual(['Bagagem despachada'])
  })
  it('opção criada à mão vale na categoria (e no tipo, quando for específica)', () => {
    expect(opcoesDisponiveis('includes', 'hospedagem', 'Hotel', [custom({})])).toContain('Churrasqueira')
    expect(opcoesDisponiveis('includes', 'pacote', 'Tour guiado', [custom({})])).not.toContain('Churrasqueira')
    expect(opcoesDisponiveis('includes', 'passagem', 'Avião', [custom({ category: 'passagem', kind: 'Ônibus' })])).not.toContain('Churrasqueira')
  })
})

describe('comparação dentro da categoria', () => {
  const a = orc({ id: 'a', amount: 1000, quality: 8, includes: ['Café da manhã', 'Wi-Fi grátis'], pros: ['Vista bonita'] })
  const b = orc({ id: 'b', amount: 1120, quality: 9, includes: ['Wi-Fi grátis', 'Piscina', 'Spa'], cons: ['Barulhento'] })
  it('mais barato, melhor nota, inclui mais e diferença', () => {
    const c = compararCategoria([a, b])
    expect(c.maisBarato).toBe('a'); expect(c.melhorNota).toBe('b'); expect(c.incluiMais).toBe('b')
    expect(c.diferenca.b).toEqual({ valor: 120, pct: 12 }); expect(c.diferenca.a.valor).toBe(0)
  })
  it('separa o que difere do que é igual', () => {
    const c = compararCategoria([a, b])
    expect(c.incluso.find((l) => l.item === 'Wi-Fi grátis')?.difere).toBe(false)
    expect(c.incluso.find((l) => l.item === 'Café da manhã')).toMatchObject({ difere: true, presentes: ['a'] })
  })
  it('empate no preço não destaca ninguém', () => {
    expect(compararCategoria([orc({ id: 'a' }), orc({ id: 'b' })]).maisBarato).toBeNull()
  })
})

describe('estrelas', () => {
  it('preenchem proporcionalmente (nota 7 de 10 = 3,5 estrelas)', () => {
    expect([0, 1, 2, 3, 4].map((i) => fracaoEstrela(7, i))).toEqual([1, 1, 1, 0.5, 0])
  })
})

describe('migração do orçamento antigo', () => {
  const item = (category: string, kind: string, amount: number, per_person = false) => ({ category, kind, amount, currency: 'BRL' as const, exchange_rate: 1, per_person })
  it('hospedagem e transporte viram orçamentos de Hospedagem e Passagem, sem perder valor', () => {
    const novos = migrarOrcamentoAntigo({ name: 'Avião + hotel', includes: ['bagagem'], pros: 'Rápido; Central', cons: '', quality: 4, chosen: true },
      [item('transporte', 'aviao', 1800, true), item('hospedagem', 'hotel', 2400), item('passeios', 'passeio', 300)])
    expect(novos.map((n) => n.category)).toEqual(['hospedagem', 'passagem', 'pacote'])
    expect(novos.reduce((s, n) => s + totalCasal(n), 0)).toBe(3600 + 2400 + 300)
    expect(novos[0]).toMatchObject({ kind: 'Hotel', quality: 8, pros: ['Rápido', 'Central'], includes: ['bagagem'], chosen: true })
    expect(novos[1].kind).toBe('Avião')
  })
  it('orçamento só com o previsto antigo vira um pacote completo com o mesmo nome', () => {
    const [n] = migrarOrcamentoAntigo({ name: 'Orçamento', includes: [], pros: '', cons: '', quality: null, chosen: true }, [item('outros', 'outro', 5000)])
    expect(n).toMatchObject({ category: 'pacote', kind: 'Pacote completo da viagem', amount: 5000, name: 'Orçamento' })
  })
})

describe('listas de chips enxutas', () => {
  it('cada grupo (incluso, prós, contras) tem no máximo 5 opções prontas, em todas as categorias e tipos', () => {
    expect(LIMITE_CHIPS).toBe(5)
    for (const cat of categoriasOrcamento) {
      for (const tipo of tiposPorCategoria[cat]) {
        for (const campo of ['includes', 'pros', 'cons'] as const) expect(opcoesProntas(campo, cat, tipo).length, `${cat}/${tipo}/${campo}`).toBeLessThanOrEqual(5)
      }
    }
    for (const tipo of Object.keys(inclusoPassagemPorTipo)) expect(inclusoPassagemPorTipo[tipo]).toHaveLength(5)
  })
  it('cascata: categoria → tipo → chips de incluso da passagem', () => {
    expect(opcoesProntas('includes', 'passagem', 'Avião')).toEqual(['Bagagem de mão', 'Bagagem despachada', 'Marcação de assento', 'Remarcação sem taxa', 'Refeição a bordo'])
    expect(opcoesProntas('includes', 'passagem', 'Carro próprio')).toContain('Pedágios')
    expect(opcoesProntas('includes', 'hospedagem', 'Hotel')).toEqual(['Café da manhã', 'Wi-Fi grátis', 'Estacionamento grátis', 'Ar-condicionado', 'Cancelamento grátis'])
    expect(opcoesProntas('pros', 'pacote', 'Tour guiado')).toContain('Guia local')
  })
  it('chips personalizados já salvos continuam disponíveis além dos 5 prontos', () => {
    const lista = opcoesDisponiveis('includes', 'hospedagem', 'Hotel', [custom({})])
    expect(lista).toHaveLength(6)
    expect(lista).toContain('Churrasqueira')
  })
})

describe('comparação simplificada: diferenças', () => {
  const a = orc({ id: 'a', amount: 1000, includes: ['Café da manhã', 'Wi-Fi grátis'] }), b = orc({ id: 'b', amount: 1150, includes: ['Wi-Fi grátis', 'Ar-condicionado'] })
  it('por padrão mostra só os itens que diferem; com "mostrar iguais", todos', () => {
    const c = compararCategoria([a, b])
    expect(itensVisiveis(c.incluso, false).map((l) => l.item)).toEqual(['Café da manhã', 'Ar-condicionado'])
    expect(itensVisiveis(c.incluso, true).map((l) => l.item)).toEqual(['Café da manhã', 'Wi-Fi grátis', 'Ar-condicionado'])
  })
  it('se todas as opções incluem o mesmo, não sobra diferença', () => {
    const c = compararCategoria([orc({ id: 'a', includes: ['Wi-Fi grátis'] }), orc({ id: 'b', includes: ['Wi-Fi grátis'] })])
    expect(itensVisiveis(c.incluso, false)).toEqual([])
  })
  it('a mais barata não tem diferença; as outras mostram "+R$ valor, +%"', () => {
    const c = compararCategoria([a, b])
    const moeda = (v: number) => `R$ ${v}`
    expect(textoDiferenca(c.diferenca.a, moeda)).toBeNull()
    expect(textoDiferenca(c.diferenca.b, moeda)).toBe('+R$ 150, +15%')
    expect(c.maisBarato).toBe('a')
  })
  it('a barra é proporcional ao valor da opção mais cara', () => {
    expect(proporcao(1150, 1150)).toBe(100)
    expect(proporcao(1000, 1150)).toBe(87)
    expect(proporcao(0, 0)).toBe(0)
  })
})

describe('custos adicionais', () => {
  const extra = (p: Partial<{ amount: number; per_person: boolean }> = {}) => ({ id: 'e', name: 'Taxa', amount: 100, per_person: false, ...p })
  it('sem adicionais o total é o mesmo de antes', () => {
    expect(totalCasal(orc({ amount: 1000 }))).toBe(1000)
    expect(totalAdicionais(orc({}))).toBe(0)
  })
  it('soma adicionais do casal', () => expect(totalCasal(orc({ amount: 1000, extras: [extra({ amount: 150 })] }))).toBe(1150))
  it('adicional por pessoa vale o dobro', () => {
    expect(totalAdicionais(orc({ extras: [extra({ amount: 80, per_person: true })] }))).toBe(160)
    expect(totalCasal(orc({ amount: 500, per_person: true, extras: [extra({ amount: 80, per_person: true }), extra({ amount: 50 })] }))).toBe(1000 + 160 + 50)
  })
  it('converte a moeda estrangeira também nos adicionais', () => {
    const b = orc({ amount: 100, currency: 'USD', exchange_rate: 5, extras: [extra({ amount: 10 })] })
    expect(valorBase(b)).toBe(500); expect(totalAdicionais(b)).toBe(50); expect(totalCasal(b)).toBe(550)
  })
  it('"Mais barato" usa o total com adicionais', () => {
    const a = orc({ id: 'a', amount: 1000, extras: [extra({ amount: 300 })] }) // 1300
    const b = orc({ id: 'b', amount: 1200 })
    expect(compararCategoria([a, b]).maisBarato).toBe('b')
    expect(compararCategoria([a, b]).diferenca.a.valor).toBe(100)
  })
  it('resumo dos cards', () => {
    expect(resumoContagens(orc({ includes: ['a', 'b', 'c'], pros: ['x', 'y'], cons: ['z'], extras: [extra()] }))).toBe('3 inclusos, 2 prós, 1 contra, 1 adicional')
    expect(resumoContagens(orc({}))).toBe('')
  })
  it('opções prontas de adicionais: 5 por categoria', () => {
    for (const c of ['hospedagem', 'passagem', 'pacote'] as const) expect(adicionaisProntos[c]).toHaveLength(5)
    expect(adicionaisProntos.hospedagem).toContain('Late check-out')
  })
})
