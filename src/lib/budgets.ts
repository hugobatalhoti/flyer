import { opcoesProntas } from './catalogos/orcamento'
import { countTripDays } from './datas'
import type { Budget, BudgetCategory, BudgetCustomOption, BudgetField, CustoAdicional, Currency, LegacyBudgetItem } from './types'

/** O app é de duas pessoas: "por pessoa" é sempre o total do casal dividido por 2. */
export const PESSOAS = 2

type Valor = Pick<Budget, 'amount' | 'currency' | 'exchange_rate' | 'per_person'> & { extras?: CustoAdicional[] }

const emReais = (v: number, b: Pick<Budget, 'currency' | 'exchange_rate'>) => v * (b.currency === 'BRL' ? 1 : b.exchange_rate)
/** Valor base do casal em reais (sem os custos adicionais). */
export function valorBase(b: Valor): number {
  return emReais(b.amount, b) * (b.per_person ? PESSOAS : 1)
}
/** Soma dos custos adicionais, em reais para o casal (itens por pessoa valem o dobro). */
export function totalAdicionais(b: Valor): number {
  return (b.extras ?? []).reduce((s, e) => s + emReais(e.amount, b) * (e.per_person ? PESSOAS : 1), 0)
}
/** Total do casal em reais: valor base + custos adicionais. É este o total usado em todo o app. */
export function totalCasal(b: Valor): number {
  return valorBase(b) + totalAdicionais(b)
}
export const valorPorPessoa = (total: number) => total / PESSOAS
export const valorPorDia = (total: number, dias: number) => (dias > 0 ? total / dias : 0)
/** Noites da hospedagem: dia final menos o inicial (mínimo 1). */
export function noitesDaViagem(inicio: string, fim: string) {
  return Math.max(1, countTripDays(inicio, fim).noites)
}
/** Noites pagas na hospedagem: as informadas no orçamento (quando cabem na viagem) ou as da viagem. */
export function noitesPagas(b: Pick<Budget, 'schedule'> | undefined, t: { start_date: string; end_date: string }) {
  const total = noitesDaViagem(t.start_date, t.end_date), n = Number(b?.schedule?.noites)
  return n > 0 && n <= total ? n : total
}
/** Número de dias da viagem, contando ida e volta. */
export function diasDaViagem(inicio: string, fim: string) {
  return Math.max(1, countTripDays(inicio, fim).dias)
}

/** O previsto da viagem é a soma dos orçamentos escolhidos (um de hospedagem, um de passagem, vários pacotes). */
export function previstoDaViagem(orcamentos: Budget[]): number {
  return Math.round(orcamentos.filter((b) => b.chosen).reduce((s, b) => s + totalCasal(b), 0) * 100) / 100
}

/** Hospedagem e passagem aceitam só um escolhido; pacotes aceitam vários. Devolve os ids que mudam de estado. */
export function alternarEscolha(orcamentos: Budget[], alvo: Budget, escolher: boolean): { ligar: string[]; desligar: string[] } {
  if (!escolher) return { ligar: [], desligar: alvo.chosen ? [alvo.id] : [] }
  const desligar = alvo.category === 'pacote' ? [] : orcamentos.filter((o) => o.trip_id === alvo.trip_id && o.category === alvo.category && o.chosen && o.id !== alvo.id).map((o) => o.id)
  return { ligar: alvo.chosen ? [] : [alvo.id], desligar }
}

// ---------- Cascata categoria → tipo → chips ----------
export type Selecoes = Record<BudgetField, string[]>
export function opcoesDisponiveis(campo: BudgetField, categoria: BudgetCategory, tipo: string, custom: BudgetCustomOption[]): string[] {
  const prontas = opcoesProntas(campo, categoria, tipo)
  const minhas = custom.filter((c) => c.field === campo && c.category === categoria && (c.kind === null || c.kind === tipo)).map((c) => c.label)
  return [...prontas, ...minhas.filter((m) => !prontas.includes(m))]
}
/** Ao trocar categoria ou tipo: mantém o que ainda é compatível e informa o que saiu. */
export function reconciliarSelecoes(sel: Selecoes, categoria: BudgetCategory, tipo: string, custom: BudgetCustomOption[]) {
  const mantidos = { includes: [] as string[], pros: [] as string[], cons: [] as string[] }
  const removidos: string[] = []
  for (const campo of ['includes', 'pros', 'cons'] as const) {
    const ok = new Set(opcoesDisponiveis(campo, categoria, tipo, custom))
    for (const s of sel[campo]) (ok.has(s) ? mantidos[campo] : removidos).push(s)
  }
  return { mantidos, removidos }
}
/** O tipo é válido para a categoria? Senão, o primeiro da lista. */
export const tipoCompativel = (tipo: string, tipos: string[]) => (tipos.includes(tipo) ? tipo : tipos[0])

// ---------- Comparação (sempre dentro de UMA categoria) ----------
export type LinhaComparacao = { item: string; presentes: string[]; difere: boolean }
export type Comparacao = {
  maisBarato: string | null
  melhorNota: string | null
  incluiMais: string | null
  diferenca: Record<string, { valor: number; pct: number }>
  incluso: LinhaComparacao[]
  pros: LinhaComparacao[]
  contras: LinhaComparacao[]
}
function matriz(orcs: Budget[], campo: BudgetField): LinhaComparacao[] {
  const todos = [...new Set(orcs.flatMap((o) => o[campo]))]
  return todos.map((item) => {
    const presentes = orcs.filter((o) => o[campo].includes(item)).map((o) => o.id)
    return { item, presentes, difere: presentes.length !== orcs.length }
  })
}
const unicoMelhor = (ids: { id: string; v: number }[], menor: boolean) => {
  if (ids.length === 0) return null
  const m = ids.reduce((a, b) => ((menor ? b.v < a.v : b.v > a.v) ? b : a))
  return ids.filter((x) => x.v === m.v).length === ids.length && ids.length > 1 ? null : m.id // empate geral não destaca ninguém
}
export function compararCategoria(orcs: Budget[]): Comparacao {
  const totais = orcs.map((o) => ({ id: o.id, v: totalCasal(o) }))
  const menor = totais.length ? Math.min(...totais.map((t) => t.v)) : 0
  const maisBarato = unicoMelhor(totais, true)
  const notas = orcs.filter((o) => o.quality != null).map((o) => ({ id: o.id, v: o.quality as number }))
  const incl = orcs.map((o) => ({ id: o.id, v: o.includes.length }))
  return {
    maisBarato,
    melhorNota: unicoMelhor(notas, false),
    incluiMais: incl.some((x) => x.v > 0) ? unicoMelhor(incl, false) : null,
    diferenca: Object.fromEntries(totais.map((t) => [t.id, { valor: t.v - menor, pct: menor > 0 ? Math.round(((t.v - menor) / menor) * 100) : 0 }])),
    incluso: matriz(orcs, 'includes'), pros: matriz(orcs, 'pros'), contras: matriz(orcs, 'cons'),
  }
}

/** Estrelas preenchidas proporcionalmente: nota 0–10 → 0–5 estrelas (frações permitidas). */
export const estrelas = (nota: number | null) => (nota == null ? 0 : Math.max(0, Math.min(5, nota / 2)))
export const fracaoEstrela = (nota: number | null, i: number) => Math.max(0, Math.min(1, estrelas(nota) - i))

// ---------- Migração do modelo antigo (orçamento com itens) para orçamentos por categoria ----------
const mapaCategoria: Record<string, BudgetCategory> = { transporte: 'passagem', hospedagem: 'hospedagem', alimentacao: 'pacote', passeios: 'pacote', outros: 'pacote' }
const mapaTipo: Record<string, string> = { aviao: 'Avião', onibus: 'Ônibus', carro: 'Carro alugado', hotel: 'Hotel', airbnb: 'Airbnb ou apartamento', pousada: 'Pousada', passeio: 'Passeio avulso', restaurante: 'Passeio avulso' }
const tipoPadrao: Record<BudgetCategory, string> = { hospedagem: 'Hotel', passagem: 'Avião', pacote: 'Pacote completo da viagem' }
type Antigo = { name: string; includes: string[]; pros: string | string[]; cons: string | string[]; quality: number | null; chosen: boolean }
const dividir = (t: string | string[]) => (Array.isArray(t) ? t : t.split(/[;\n]+/).map((x) => x.trim()).filter(Boolean))
type ItemAntigo = Pick<LegacyBudgetItem, 'category' | 'kind' | 'amount' | 'currency' | 'exchange_rate' | 'per_person'>
export type NovoOrcamento = Omit<Budget, 'id' | 'created_at' | 'updated_at' | 'trip_id'>
/** Cada orçamento antigo vira um orçamento por categoria (hospedagem, passagem, pacote), com os mesmos valores. */
export function migrarOrcamentoAntigo(b: Antigo, itens: ItemAntigo[]): NovoOrcamento[] {
  const grupos = new Map<BudgetCategory, { total: number; tipo: string | null }>()
  for (const i of itens) {
    const cat = mapaCategoria[i.category] ?? 'pacote'
    const g = grupos.get(cat) ?? { total: 0, tipo: null }
    g.total += totalCasal({ amount: i.amount, currency: i.currency, exchange_rate: i.exchange_rate, per_person: i.per_person })
    g.tipo ??= cat === 'pacote' ? null : (mapaTipo[i.kind] ?? null)
    grupos.set(cat, g)
  }
  if (grupos.size === 0) return []
  const ordem: BudgetCategory[] = ['hospedagem', 'passagem', 'pacote']
  const cats = ordem.filter((c) => grupos.has(c))
  const rotulos: Record<BudgetCategory, string> = { hospedagem: 'Hospedagem', passagem: 'Passagem', pacote: 'Pacotes' }
  return cats.map((cat, idx) => {
    const g = grupos.get(cat)!
    const primeiro = idx === 0 // inclusos, prós, contras e nota ficam no primeiro grupo
    return {
      name: cats.length === 1 ? b.name : `${b.name} · ${rotulos[cat]}`, category: cat, kind: g.tipo ?? tipoPadrao[cat],
      amount: Math.round(g.total * 100) / 100, currency: 'BRL' as Currency, exchange_rate: 1, per_person: false,
      quality: primeiro && b.quality != null ? Math.min(10, b.quality * 2) : null, link: '',
      includes: primeiro ? b.includes : [], pros: primeiro ? dividir(b.pros) : [], cons: primeiro ? dividir(b.cons) : [],
      notes: `Migrado do orçamento “${b.name}”.`, chosen: b.chosen, extras: [], schedule: {},
    }
  })
}

// ---------- Tela de comparação ----------
/** Itens do "Incluso" que aparecem na tabela: só os que diferem entre as opções; com `mostrarIguais`, todos. */
export const itensVisiveis = (linhas: LinhaComparacao[], mostrarIguais: boolean) => (mostrarIguais ? linhas : linhas.filter((l) => l.difere))
/** Largura da barra fina: valor proporcional ao maior da linha (0 a 100). */
export const proporcao = (valor: number, maximo: number) => (maximo > 0 ? Math.max(0, Math.min(100, Math.round((valor / maximo) * 100))) : 0)
/** Diferença para a opção mais barata, em texto: "+R$ 120, +15%". A mais barata não tem diferença. */
export const textoDiferenca = (d: { valor: number; pct: number } | undefined, moeda: (v: number) => string) => (!d || d.valor <= 0 ? null : `+${moeda(d.valor)}, +${d.pct}%`)

// ---------- Resumo compacto do card ----------
const pl = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
/** "3 inclusos, 2 prós, 1 contra, 1 adicional" (só o que existe). */
export function resumoContagens(b: Pick<Budget, 'includes' | 'pros' | 'cons' | 'extras'>): string {
  const partes = [
    b.includes.length && pl(b.includes.length, 'incluso', 'inclusos'),
    b.pros.length && pl(b.pros.length, 'pró', 'prós'),
    b.cons.length && pl(b.cons.length, 'contra', 'contras'),
    (b.extras ?? []).length && pl((b.extras ?? []).length, 'adicional', 'adicionais'),
  ].filter(Boolean) as string[]
  return partes.join(', ')
}
