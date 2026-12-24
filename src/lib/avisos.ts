import { periodoCompacto } from './datas'
import { formatarMoeda } from './finance'
import { nomeDoMes } from './planoMensal'
import type { Currency } from './types'

/**
 * Textos das notificações. O título diz quem fez o quê e cabe em UMA linha no celular (até 30 letras);
 * nomes de viagens e livros, que podem ser longos, ficam na mensagem, junto do que muda para quem recebe.
 * Os lembretes também existem em SQL (gerar_lembretes): mudou aqui, mude na migração.
 */
export type Aviso = { titulo: string; mensagem: string }
const semPrefixo = (meta: string) => meta.replace(/^Viagem: /, '')
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export const avisoDeGasto = (quem: string, g: { oQue: string; valor: number; moeda: Currency; viagem: string; suaParte: number; vocePagou: boolean }): Aviso => ({
  titulo: `${quem} registrou um gasto`,
  mensagem: `${g.oQue}: ${formatarMoeda(g.valor, g.moeda)}${g.viagem && ` em ${g.viagem}`}. ${g.vocePagou ? `Você pagou, e a parte de ${quem} é ${formatarMoeda(g.valor - g.suaParte, g.moeda)}.` : `Sua parte é ${formatarMoeda(g.suaParte, g.moeda)}.`}`,
})
export const avisoDeAcerto = (a: { devedor: string; credor: string; valor: number; resta: number }): Aviso => ({
  titulo: 'Pagamento entre vocês',
  mensagem: `${a.devedor} pagou ${formatarMoeda(a.valor)} a ${a.credor}. ${a.resta >= 0.01 ? `Ainda faltam ${formatarMoeda(a.resta)} para acertar.` : 'As contas estão acertadas.'}`,
})
export const avisoDeValorGuardado = (quem: string, v: { valor: number; meta: string; guardado: number; alvo: number | null; seu?: boolean }): Aviso => ({
  titulo: v.seu ? `${quem} registrou seu valor` : `${quem} guardou dinheiro`,
  mensagem: `${v.seu ? `${formatarMoeda(v.valor)} em seu nome` : `Mais ${formatarMoeda(v.valor)}`} para ${semPrefixo(v.meta)}. Vocês já têm ${formatarMoeda(v.guardado)}${v.alvo ? ` de ${formatarMoeda(v.alvo)}` : ''}.`,
})
export const avisoDeViagemNova = (quem: string, v: { nome: string; inicio: string; fim: string; simulada?: boolean }): Aviso => ({
  titulo: `${quem} criou uma viagem`,
  mensagem: `${v.nome}, ${periodoCompacto(v.inicio, v.fim)}. ${v.simulada ? 'O roteiro, o orçamento e a meta já estão prontos para você ver.' : 'Veja as datas e ajude a montar o roteiro.'}`,
})
export const avisoDeViagemAlterada = (quem: string, v: { nome: string; inicio: string; fim: string; mudouData: boolean }): Aviso => ({
  titulo: `${quem} mudou a viagem`,
  mensagem: v.mudouData ? `${v.nome} agora é de ${periodoCompacto(v.inicio, v.fim)}. Confira se as datas servem para você.` : `Os dados de ${v.nome} foram atualizados. As datas continuam as mesmas.`,
})
export const avisoDeFotos = (quem: string, n: number, livro: string): Aviso => ({ titulo: `${quem} adicionou ${plural(n, 'foto', 'fotos')}`, mensagem: `${n === 1 ? 'Ela já está' : 'Elas já estão'} no livro “${livro}”.` })
export const avisoDeHistoria = (quem: string, livro: string): Aviso => ({ titulo: `${quem} escreveu no livro`, mensagem: `A história de “${livro}” tem texto novo para você ler.` })
export const avisoDeLivro = (quem: string, livro: string): Aviso => ({ titulo: `${quem} criou um livro`, mensagem: `“${livro}” já pode receber as suas fotos também.` })

/** `marco`: 30, 15, 7 ou 1. */
export const avisoDeContagem = (dias: number, marco: number, viagem: string, inicio: string): Aviso => ({
  titulo: dias === 1 ? 'A viagem é amanhã' : `Faltam ${dias} dias para viajar`,
  mensagem: dias === 1 ? `${viagem} começa amanhã. Confira o checklist e os documentos.`
    : `${viagem} começa em ${inicio.split('-').reverse().join('/')}. ${marco === 30 ? 'Bom momento para fechar passagem e hospedagem.' : marco === 15 ? 'Confira as reservas e o roteiro.' : 'Hora de ver o checklist e arrumar as malas.'}`,
})
export const avisoDoMes = (mes: string, valor: number, meta: string, meio: boolean): Aviso => (meio
  ? { titulo: `Já guardou em ${nomeDoMes(mes)}?`, mensagem: `Sua parte para ${semPrefixo(meta)} é ${formatarMoeda(valor)}. Se não der, toque em “Não guardei” e ela passa para o próximo mês.` }
  : { titulo: `Sua parte de ${nomeDoMes(mes)}`, mensagem: `Guarde ${formatarMoeda(valor)} para ${semPrefixo(meta)} e toque em “Guardei” no app.` })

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
