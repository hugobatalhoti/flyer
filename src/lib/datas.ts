import { addDays, differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Datas do app: sempre "yyyy-MM-dd" em horário LOCAL.
 * Nunca use toISOString()/new Date("yyyy-MM-dd") para dias: ambos interpretam em UTC e deslocam o dia no fuso de São Paulo.
 */
export const lerData = (iso: string): Date => parseISO(iso.slice(0, 10))
export const gravarData = (d: Date): string => format(d, 'yyyy-MM-dd')
export const hojeLocal = (): string => gravarData(new Date())
export const somarDias = (iso: string, n: number): string => gravarData(addDays(lerData(iso), n))

export type DiasDaViagem = { dias: number; noites: number }

/**
 * Contagem inclusiva: 26 a 29 = 4 dias e 3 noites; mesmo dia = 1 dia e 0 noites.
 * Fim vazio, inválido ou antes do início conta como um único dia.
 */
export function countTripDays(start: string, end?: string | null): DiasDaViagem {
  const a = start ? lerData(start) : null
  if (!a || !isValid(a)) return { dias: 0, noites: 0 }
  const b = end ? lerData(end) : a
  const noites = isValid(b) ? Math.max(0, differenceInCalendarDays(b, a)) : 0
  return { dias: noites + 1, noites }
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
export const textoDias = ({ dias, noites }: DiasDaViagem) => `${plural(dias, 'dia', 'dias')}, ${plural(noites, 'noite', 'noites')}`

/** "26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)" */
export function rotuloPeriodo(inicio: string, fim?: string | null): string {
  if (!inicio) return ''
  const f = (iso: string) => format(lerData(iso), 'd MMM yyyy', { locale: ptBR }).replace(/\./g, '')
  const fimOk = fim && fim >= inicio ? fim : inicio
  return `${f(inicio)} - ${f(fimOk)} (${textoDias(countTripDays(inicio, fimOk))})`
}

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
/** Período numa linha só e compacto: "26 a 29 mar 2027", "26 mar a 3 abr 2027" ou "28 dez 2026 a 3 jan 2027". */
export function periodoCompacto(inicio: string, fim?: string | null): string {
  if (!inicio) return ''
  const a = lerData(inicio), b = fim && fim >= inicio ? lerData(fim) : a
  const [da, ma, ya] = [a.getDate(), a.getMonth(), a.getFullYear()], [db, mb, yb] = [b.getDate(), b.getMonth(), b.getFullYear()]
  if (da === db && ma === mb && ya === yb) return `${da} ${MES[ma]} ${ya}`
  if (ya === yb && ma === mb) return `${da} a ${db} ${MES[ma]} ${ya}`
  if (ya === yb) return `${da} ${MES[ma]} a ${db} ${MES[mb]} ${ya}`
  return `${da} ${MES[ma]} ${ya} a ${db} ${MES[mb]} ${yb}`
}
