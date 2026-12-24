import type { Goal, GoalContribution, Person, Trip } from './types'

/**
 * Plano mensal da meta de viagem, por pessoa: cada um tem metade da meta e confirma a própria parte de cada mês.
 * Os meses vão do atual até o mês da viagem (contando os dois). "Guardei" registra o valor e o que falta é recalculado;
 * "Não guardei" soma a parte do mês no mês seguinte da mesma pessoa.
 * A mesma conta existe no banco (função gerar_lembretes_do_mes): ao mudar aqui, mude lá.
 */
export type RespostaDoMes = { status: 'guardado' | 'nao'; valor: number; aporte?: string }
export type Respostas = Record<string, Partial<Record<Person, RespostaDoMes>>> // chave "AAAA-MM"

export type ParcelaDoMes = { mes: string; valor: number }
export type PlanoDaPessoa = {
  /** aberto: falta responder este mês; guardado/nao: já respondido (ou coberto por valores guardados no mês). */
  situacao: 'aberto' | 'guardado' | 'nao'
  alvo: number
  guardado: number
  falta: number
  /** Quanto precisa guardar neste mês (0 se já resolvido). */
  aGuardar: number
  /** Valor que veio de um mês não guardado, já incluído na primeira parcela em aberto. */
  acumulado: number
  /** Parcelas que ainda estão por vir (inclui o mês atual quando está aberto). */
  parcelas: ParcelaDoMes[]
}
export type PlanoMensal = { mes: string; meses: string[]; alvo: number; guardado: number; falta: number; acumulado: number; pessoas: Record<Person, PlanoDaPessoa> }

export const PESSOAS_DO_PLANO: Person[] = ['hugo', 'cecilia']

const c = (n: number) => Math.round(n * 100) / 100
export const mesDe = (iso: string) => iso.slice(0, 7)

export function mesesEntre(de: string, ate: string): string[] {
  const lista: string[] = []
  let [a, m] = de.split('-').map(Number)
  while (`${a}-${String(m).padStart(2, '0')}` <= ate) {
    lista.push(`${a}-${String(m).padStart(2, '0')}`)
    if (++m > 12) { m = 1; a++ }
  }
  return lista
}

/** "janeiro" (ou "janeiro de 2028" quando o ano muda). */
export function nomeDoMes(mes: string, anoDeReferencia?: string) {
  const [a, m] = mes.split('-').map(Number)
  const nome = new Date(a, m - 1, 15).toLocaleDateString('pt-BR', { month: 'long' })
  return anoDeReferencia && String(a) !== anoDeReferencia.slice(0, 4) ? `${nome} de ${a}` : nome
}

/** Só metas financeiras de viagem, ativas, com prazo que ainda não passou. */
export function planoMensal(meta: Goal, aportes: GoalContribution[], hoje: string, viagem?: Trip): PlanoMensal | null {
  const prazo = meta.deadline ?? viagem?.start_date
  const alvo = meta.target_amount ?? 0
  if (meta.kind !== 'financeira_viagem' || meta.status !== 'ativa' || !prazo || alvo <= 0 || hoje > prazo) return null

  const mes = mesDe(hoje), meses = mesesEntre(mes, mesDe(prazo))
  const daMeta = aportes.filter((a) => a.goal_id === meta.id)
  const soma = (l: GoalContribution[]) => c(l.reduce((s, a) => s + a.amount, 0))
  const guardado = soma(daMeta)
  const metade = metades(alvo)
  const pessoa = (p: Person): PlanoDaPessoa => {
    const meus = daMeta.filter((a) => a.person === p)
    // quem guardou além da própria metade alivia a parte do outro
    const doOutro = c(guardado - soma(meus))
    return planoDaPessoa({
      alvo: c(Math.max(0, Math.min(metade[p], alvo - doOutro))), guardado: soma(meus), doMes: soma(meus.filter((a) => mesDe(a.contributed_on) === mes)), meses,
      respostas: Object.fromEntries(Object.entries(meta.monthly_checks ?? {}).flatMap(([m, r]) => (r[p] ? [[m, r[p]!]] : []))),
    })
  }
  const pessoas = { hugo: pessoa('hugo'), cecilia: pessoa('cecilia') }
  return { mes, meses, alvo, guardado, falta: c(Math.max(0, alvo - guardado)), acumulado: c(pessoas.hugo.acumulado + pessoas.cecilia.acumulado), pessoas }
}

function planoDaPessoa({ alvo, guardado, doMes, meses, respostas }: { alvo: number; guardado: number; doMes: number; meses: string[]; respostas: Record<string, RespostaDoMes> }): PlanoDaPessoa {
  const mes = meses[0]
  const falta = c(Math.max(0, alvo - guardado))
  /** O "não guardei" mais recente antes de `antesDe` vai inteiro para o primeiro mês em aberto. */
  const acumuladoAntes = (antesDe: string) => {
    const ultimo = Object.keys(respostas).filter((k) => k < antesDe).sort().at(-1)
    return ultimo && respostas[ultimo].status === 'nao' ? respostas[ultimo].valor : 0
  }
  const dividir = (total: number, abertos: string[], acumulado: number) => {
    const extra = abertos.length ? Math.min(acumulado, total) : 0
    const base = abertos.length ? Math.floor(((total - extra) / abertos.length) * 100) / 100 : 0
    const parcelas = abertos.map((m, i) => ({
      mes: m,
      // a última parcela leva os centavos que sobraram
      valor: c((i === abertos.length - 1 ? total - extra - base * (abertos.length - 1) : base) + (i === 0 ? extra : 0)),
    })).filter((p) => p.valor > 0)
    return { parcelas, acumulado: extra }
  }

  let situacao = (respostas[mes]?.status ?? 'aberto') as PlanoDaPessoa['situacao']
  if (situacao === 'aberto') {
    // o que já entrou neste mês (pelo botão "Guardar valor") abate a parcela do mês
    const plano = dividir(c(Math.max(0, alvo - (guardado - doMes))), meses, acumuladoAntes(mes))
    const parcela = plano.parcelas[0]?.mes === mes ? plano.parcelas[0].valor : 0
    const aGuardar = c(Math.max(0, Math.min(falta, parcela - doMes)))
    if (aGuardar > 0) return { situacao, alvo, guardado, falta, aGuardar, acumulado: plano.acumulado, parcelas: [{ mes, valor: aGuardar }, ...plano.parcelas.slice(1)] }
    situacao = 'guardado'
  }
  return { situacao, alvo, guardado, falta, aGuardar: 0, ...dividir(falta, meses.slice(1), acumuladoAntes(meses[1] ?? mes + '~')) }
}

/** Metade para cada um; o centavo que sobrar fica com o Hugo. */
export function metades(valor: number) {
  const cecilia = Math.floor(valor * 50) / 100
  return { hugo: c(valor - cecilia), cecilia }
}
