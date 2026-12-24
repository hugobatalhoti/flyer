import { periodoCompacto } from './datas'
import { formatarMoeda } from './finance'
import { nomeDoMes } from './planoMensal'
import type { Currency } from './types'

/**
 * Textos das notificações. Título (até 30 letras) e mensagem (até 43) cabem em UMA linha cada no celular;
 * o iPhone ainda põe sozinho um "from Flyer" entre os dois, e isso não dá para tirar.
 * Os lembretes também existem em SQL (gerar_lembretes, na última migração de avisos): mudou aqui, mude lá.
 */
export type Aviso = { titulo: string; mensagem: string }
/** Nome longo é cortado para não quebrar a linha. */
export const curto = (nome: string, max = 18) => (nome.length > max ? `${nome.slice(0, max - 1).trimEnd()}…` : nome)
/** Sem os centavos quando são zero: R$ 120. */
const reais = (v: number, moeda?: Currency) => formatarMoeda(v, moeda).replace(/,00$/, '')
/** Valor só para dar ideia: acima de mil, sem centavos. */
const redondo = (v: number, moeda?: Currency) => reais(v >= 1000 ? Math.round(v) : v, moeda)
const daMeta = (titulo: string) => curto(titulo.replace(/^Viagem: /, ''))

export const avisoDeGasto = (quem: string, g: { oQue: string; valor: number; moeda: Currency; suaParte: number; vocePagou: boolean }): Aviso => ({
  titulo: `${quem} registrou um gasto`,
  mensagem: `${curto(g.oQue, 12)}, ${redondo(g.valor, g.moeda)}. ${g.vocePagou ? `${quem} deve ${reais(g.valor - g.suaParte, g.moeda)}` : `Sua parte: ${reais(g.suaParte, g.moeda)}`}`,
})
export const avisoDeAcerto = (a: { devedor: string; valor: number; resta: number }): Aviso => ({
  titulo: 'Pagamento registrado',
  mensagem: `${a.devedor} pagou ${redondo(a.valor)}. ${a.resta >= 0.01 ? `Faltam ${redondo(a.resta)}` : 'Contas acertadas'}`,
})
export const avisoDeValorGuardado = (quem: string, v: { valor: number; meta: string; guardado: number; alvo: number | null; seu?: boolean }): Aviso => ({
  titulo: v.seu ? 'Valor guardado em seu nome' : `${quem} guardou ${reais(v.valor)}`,
  mensagem: `${daMeta(v.meta)}: ${reais(v.guardado)}${v.alvo ? ` de ${reais(v.alvo)}` : ' guardados'}`,
})
export const avisoDeViagemNova = (quem: string, v: { nome: string; inicio: string; fim: string }): Aviso => ({ titulo: `${quem} criou uma viagem`, mensagem: `${curto(v.nome)}, ${periodoCompacto(v.inicio, v.fim)}` })
export const avisoDeViagemAlterada = (quem: string, v: { nome: string; inicio: string; fim: string; mudouData: boolean }): Aviso => (v.mudouData
  ? { titulo: `${quem} mudou as datas`, mensagem: `${curto(v.nome)}: ${periodoCompacto(v.inicio, v.fim)}` }
  : { titulo: `${quem} mudou a viagem`, mensagem: `${curto(v.nome)}: dados atualizados` })
export const avisoDeFotos = (quem: string, n: number, livro: string): Aviso => ({ titulo: `${quem} adicionou ${n} ${n === 1 ? 'foto' : 'fotos'}`, mensagem: `No livro “${curto(livro, 24)}”` })
export const avisoDeHistoria = (quem: string, livro: string): Aviso => ({ titulo: `${quem} escreveu no livro`, mensagem: `Leia em “${curto(livro, 24)}”` })
export const avisoDeLivro = (quem: string, livro: string): Aviso => ({ titulo: `${quem} criou um livro`, mensagem: `“${curto(livro, 24)}”` })

/** `marco`: 30, 15, 7 ou 1. */
export const avisoDeContagem = (dias: number, marco: number, viagem: string): Aviso => ({
  titulo: dias === 1 ? 'A viagem é amanhã' : `Faltam ${dias} dias para viajar`,
  mensagem: `${curto(viagem)}: ${dias === 1 ? 'confira os documentos' : marco === 30 ? 'feche passagem e hotel' : marco === 15 ? 'confira as reservas' : 'arrume as malas'}`,
})
export const avisoDoMes = (mes: string, valor: number, meta: string, meio: boolean): Aviso => (meio
  ? { titulo: `Já guardou em ${nomeDoMes(mes)}?`, mensagem: `Sua parte: ${reais(valor)} para ${daMeta(meta)}` }
  : { titulo: `Sua parte de ${nomeDoMes(mes)}`, mensagem: `Guarde ${reais(valor)} para ${daMeta(meta)}` })

/** O que o toque abre, pelo endereço do aviso. */
export function acaoDoAviso(link: string | null): string | null {
  if (!link) return null
  if (link.includes('aba=passagens')) return 'Ver passagem'
  if (link.includes('aba=gastos')) return 'Ver gasto'
  if (link.startsWith('/viagens/')) return 'Ver viagem'
  if (link.startsWith('/recordacoes/')) return 'Abrir livro'
  if (link.startsWith('/acerto')) return 'Ver acerto'
  if (link.startsWith('/metas')) return 'Ver meta'
  return 'Ver'
}
