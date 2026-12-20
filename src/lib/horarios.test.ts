import { describe, expect, it } from 'vitest'
import { avisosDeHorario, duracaoIda, duracaoTotal, duracaoTrecho, duracaoVolta, formatarDuracao, resumoDeHorarios, tempoNoDestino, textoCompensa } from './horarios'

describe('duração dos trechos', () => {
  it('mesmo dia', () => expect(duracaoTrecho('06:10', '08:40')).toBe(150))
  it('voo que chega no dia seguinte', () => {
    expect(duracaoTrecho('22:30', '01:15', '1')).toBe(165)
    expect(duracaoTrecho('23:50', '00:20', '1')).toBe(30)
  })
  it('chegada antes da saída no mesmo dia é inválida', () => expect(duracaoTrecho('10:00', '09:00', '0')).toBeNull())
  it('campos vazios', () => expect(duracaoTrecho('', '08:00')).toBeNull())
  it('ida, volta e total', () => {
    const h = { ida_saida: '06:10', ida_chegada: '08:40', volta_saida: '23:00', volta_chegada: '01:30', volta_dia: '1' as const }
    expect(duracaoIda(h)).toBe(150); expect(duracaoVolta(h)).toBe(150); expect(duracaoTotal(h)).toBe(300)
    expect(duracaoTotal({})).toBeNull()
  })
  it('formatação', () => { expect(formatarDuracao(150)).toBe('2 h 30 min'); expect(formatarDuracao(45)).toBe('45 min'); expect(formatarDuracao(180)).toBe('3 h') })
})

describe('tempo no destino', () => {
  const h = { ida_chegada: '08:40', volta_saida: '18:20' }
  it('26 a 29: chega 08:40 do 26 e sai 18:20 do 29 = 3 dias e 9 h 40 min', () => expect(tempoNoDestino(h, '2027-03-26', '2027-03-29')).toBe(3 * 1440 + 580))
  it('chegada +1 dia desconta o dia', () => expect(tempoNoDestino({ ...h, ida_dia: '1' }, '2027-03-26', '2027-03-29')).toBe(2 * 1440 + 580))
  it('mesmo dia', () => expect(tempoNoDestino(h, '2027-03-26', '2027-03-26')).toBe(580))
  it('sem horário de volta não calcula', () => expect(tempoNoDestino({ ida_chegada: '08:00' }, '2027-03-26', '2027-03-29')).toBeNull())
})

describe('avisos e resumo', () => {
  it('madrugada e chegada tarde', () => {
    const a = avisosDeHorario({ ida_saida: '05:59', ida_chegada: '22:01', volta_saida: '06:00', volta_chegada: '00:10' })
    expect(a.map((x) => x.campo)).toEqual(['ida_saida', 'ida_chegada', 'volta_chegada'])
    expect(avisosDeHorario({ ida_saida: '06:00', ida_chegada: '22:00' })).toEqual([])
  })
  it('resumo da passagem', () => expect(resumoDeHorarios({ category: 'passagem', kind: 'Avião', schedule: { ida_saida: '06:10', ida_chegada: '08:40', volta_saida: '18:20', volta_chegada: '20:50', conexoes: '1' } })).toBe('Ida 06:10 - 08:40, volta 18:20 - 20:50, 1 conexão'))
  it('resumo de hospedagem e pacote', () => {
    expect(resumoDeHorarios({ category: 'hospedagem', kind: 'Hotel', schedule: { checkin: '14:00', checkout: '12:00' } })).toBe('Check-in a partir de 14:00, check-out até 12:00')
    expect(resumoDeHorarios({ category: 'pacote', kind: 'Passeio avulso', schedule: { inicio: '09:00', fim: '17:00' } })).toBe('Início 09:00, término 17:00')
    expect(resumoDeHorarios({ category: 'pacote', kind: 'Passeio avulso', schedule: {} })).toBe('')
  })
  it('compensa pagar mais?', () => {
    const m = (n: number) => `R$ ${n}`
    expect(textoCompensa(180, 360, m)).toBe('+R$ 180 por +6 h no destino')
    expect(textoCompensa(180, 0, m)).toBe('+R$ 180 sem ganho de tempo no destino')
    expect(textoCompensa(180, null, m)).toBe('+R$ 180 (tempo no destino não informado)')
  })
})
