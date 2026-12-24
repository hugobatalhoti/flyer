import { differenceInCalendarDays } from 'date-fns'
import { lerData } from './datas'
import type { Budget, Horarios } from './types'

/** "HH:MM" → minutos desde 00:00 (ou null se vazio/inválido). */
export function minutos(hhmm?: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm ?? '')
  if (!m) return null
  const h = Number(m[1]), min = Number(m[2])
  return h < 24 && min < 60 ? h * 60 + min : null
}

/** Duração de um trecho em minutos. "dia" é o dia da chegada: 0 = mesmo dia, 1 = +1 dia. Chegada antes da saída no mesmo dia é inválida (null). */
export function duracaoTrecho(saida?: string, chegada?: string, dia: '0' | '1' = '0'): number | null {
  const a = minutos(saida), b = minutos(chegada)
  if (a == null || b == null) return null
  const d = b + Number(dia) * 1440 - a
  return d >= 0 ? d : null
}
export const duracaoIda = (h: Horarios) => duracaoTrecho(h.ida_saida, h.ida_chegada, h.ida_dia)
export const duracaoVolta = (h: Horarios) => duracaoTrecho(h.volta_saida, h.volta_chegada, h.volta_dia)
/** Soma de ida e volta; com só um trecho conhecido devolve esse trecho. */
export function duracaoTotal(h: Horarios): number | null {
  const [a, b] = [duracaoIda(h), duracaoVolta(h)]
  return a == null && b == null ? null : (a ?? 0) + (b ?? 0)
}

/**
 * Tempo no destino: da chegada no primeiro dia até a saída da volta no último dia da viagem (datas da viagem).
 * Sem horário de volta (ou de chegada) não há como calcular.
 */
export function tempoNoDestino(h: Horarios, inicio: string, fim: string): number | null {
  const chega = minutos(h.ida_chegada), sai = minutos(h.volta_saida)
  if (chega == null || sai == null || !inicio) return null
  const dias = Math.max(0, differenceInCalendarDays(lerData(fim || inicio), lerData(inicio)))
  const t = dias * 1440 + sai - (chega + Number(h.ida_dia ?? '0') * 1440)
  return t >= 0 ? t : null
}

/** "2 h 30 min", "45 min", "3 h" */
export function formatarDuracao(min: number | null | undefined): string {
  if (min == null) return ''
  const h = Math.floor(min / 60), m = Math.round(min % 60)
  return h && m ? `${h} h ${String(m).padStart(2, '0')} min` : h ? `${h} h` : `${m} min`
}
/** Para tempos longos no destino: "3 dias e 6 h". */
export function formatarTempoNoDestino(min: number | null | undefined): string {
  if (min == null) return ''
  const d = Math.floor(min / 1440), resto = min - d * 1440
  if (d === 0) return formatarDuracao(min)
  const h = Math.round(resto / 60)
  return `${d} ${d === 1 ? 'dia' : 'dias'}${h ? ` e ${h} h` : ''}`
}

export const rotuloConexoes = (c?: Horarios['conexoes']) => (c == null ? '' : c === '0' ? 'Direto' : c === '1' ? '1 conexão' : c === '2' ? '2 conexões' : '3 ou mais conexões')

export type Aviso = { campo: 'ida_saida' | 'ida_chegada' | 'volta_saida' | 'volta_chegada'; texto: string }
/**
 * Horários desconfortáveis (só passagem): saída ou chegada entre 00:00 e 05:59, e chegada depois das 22:00.
 */
export function avisosDeHorario(h: Horarios): Aviso[] {
  const r: Aviso[] = []
  const madrugada = (m: number | null) => m != null && m < 360
  const nomes = { ida_saida: 'Saída da ida', ida_chegada: 'Chegada da ida', volta_saida: 'Saída da volta', volta_chegada: 'Chegada da volta' } as const
  for (const campo of ['ida_saida', 'ida_chegada', 'volta_saida', 'volta_chegada'] as const) {
    const m = minutos(h[campo])
    if (madrugada(m)) r.push({ campo, texto: `${nomes[campo]} de madrugada` })
    else if (campo.endsWith('chegada') && m != null && m > 22 * 60) r.push({ campo, texto: `${nomes[campo]} depois das 22h` })
  }
  return r
}

export const temHorarios = (h: Horarios | undefined) => !!h && Object.entries(h).some(([k, v]) => k !== 'noites' && v != null && v !== '')

/** Linha compacta: "Ida 06:10 - 08:40, volta 18:20 - 20:50, 1 conexão". */
export function resumoDeHorarios(b: Pick<Budget, 'category' | 'kind' | 'schedule'>): string {
  const h = b.schedule ?? {}
  const par = (a?: string, c?: string, dia?: string) => (a || c ? `${a || '--:--'} - ${c || '--:--'}${dia === '1' ? ' (+1 dia)' : ''}` : '')
  if (b.category === 'passagem') {
    const partes: string[] = []
    const ida = par(h.ida_saida, h.ida_chegada, h.ida_dia)
    const volta = par(h.volta_saida, h.volta_chegada, h.volta_dia)
    if (b.kind === 'Carro próprio') return ida ? `Saída e chegada prevista ${ida}` : ''
    if (ida) partes.push(`${partes.length ? 'ida' : 'Ida'} ${ida}`)
    if (volta) partes.push(`${partes.length ? 'volta' : 'Volta'} ${volta}`)
    if (h.conexoes != null) partes.push(rotuloConexoes(h.conexoes).replace(/^D/, partes.length ? 'd' : 'D'))
    return partes.join(', ')
  }
  if (b.category === 'hospedagem') {
    const p = [h.checkin && `check-in a partir de ${h.checkin}`, h.checkout && `check-out até ${h.checkout}`].filter(Boolean) as string[]
    return p.length ? p.join(', ').replace(/^c/, 'C') : ''
  }
  const p = [h.inicio && `início ${h.inicio}`, h.fim && `término ${h.fim}`].filter(Boolean) as string[]
  return p.length ? p.join(', ').replace(/^i/, 'I') : ''
}

/** "+R$ 180 por +6 h no destino" para uma opção que custa mais que a mais barata. */
export function textoCompensa(difPreco: number, difTempoMin: number | null, moeda: (n: number) => string): string {
  const preco = `+${moeda(difPreco)}`
  if (difTempoMin == null) return `${preco} (tempo no destino não informado)`
  if (difTempoMin <= 0) return `${preco} sem ganho de tempo no destino`
  return `${preco} por +${formatarTempoNoDestino(difTempoMin).replace(/^(\d+ h)$/, '$1')} no destino`
}
