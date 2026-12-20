import { describe, expect, it } from 'vitest'
import { countTripDays, gravarData, hojeLocal, lerData, rotuloPeriodo, somarDias, textoDias } from './datas'

describe('countTripDays', () => {
  it('26 a 29 = 4 dias e 3 noites', () => expect(countTripDays('2027-03-26', '2027-03-29')).toEqual({ dias: 4, noites: 3 }))
  it('mesmo dia = 1 dia e 0 noites', () => expect(countTripDays('2027-03-26', '2027-03-26')).toEqual({ dias: 1, noites: 0 }))
  it('virada de mês e de ano', () => {
    expect(countTripDays('2027-03-30', '2027-04-02')).toEqual({ dias: 4, noites: 3 })
    expect(countTripDays('2026-12-30', '2027-01-02')).toEqual({ dias: 4, noites: 3 })
  })
  it('atravessa horário de verão sem perder dia', () => expect(countTripDays('2018-11-01', '2018-11-10')).toEqual({ dias: 10, noites: 9 }))
  it('fim vazio ou antes do início vira um dia', () => {
    expect(countTripDays('2027-03-26', '')).toEqual({ dias: 1, noites: 0 })
    expect(countTripDays('2027-03-26', '2027-03-20')).toEqual({ dias: 1, noites: 0 })
    expect(countTripDays('', '')).toEqual({ dias: 0, noites: 0 })
  })
  it('resultado não depende do fuso (TZ=UTC ou America/Sao_Paulo)', () => {
    // O mesmo arquivo roda nos dois fusos no script de verificação; aqui garantimos o dia local.
    const d = lerData('2027-03-29')
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2027, 2, 29])
    expect(gravarData(d)).toBe('2027-03-29')
    expect(somarDias('2027-03-29', 3)).toBe('2027-04-01')
    expect(hojeLocal()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('rótulos', () => {
  it('rótulo completo', () => expect(rotuloPeriodo('2027-03-26', '2027-03-29')).toBe('26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)'))
  it('um dia', () => expect(rotuloPeriodo('2027-03-26', '2027-03-26')).toBe('26 mar 2027 - 26 mar 2027 (1 dia, 0 noites)'))
  it('texto', () => expect(textoDias({ dias: 2, noites: 1 })).toBe('2 dias, 1 noite'))
})

import { periodoCompacto } from './datas'
describe('periodoCompacto', () => {
  it('formata o período em uma linha', () => {
    expect(periodoCompacto('2027-03-26', '2027-03-29')).toBe('26 a 29 mar 2027')
    expect(periodoCompacto('2027-03-26', '2027-04-03')).toBe('26 mar a 3 abr 2027')
    expect(periodoCompacto('2026-12-28', '2027-01-03')).toBe('28 dez 2026 a 3 jan 2027')
    expect(periodoCompacto('2027-03-26', '2027-03-26')).toBe('26 mar 2027')
  })
})
