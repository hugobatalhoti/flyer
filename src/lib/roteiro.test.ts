import { describe, expect, it } from 'vitest'
import { CENTRO_CURITIBA, SEMENTES_CURITIBA, coordenadasDaSementeValidas, itensParaSemear, situacaoDoPeriodo } from './roteiroCuritiba'
import { dentroDaCidade, foraDoHorario, haversineKm, hospedagemDaViagem, linhaDoItem, ordenarPorProximidade, primeiroNaCidade, totalPlanejado } from './roteiro'
import { ideias, ordenarDia } from './itinerary'
import type { ItineraryItem } from './types'

const item = (p: Partial<ItineraryItem>): ItineraryItem => ({ id: p.title ?? 'x', created_at: '2027-01-01T00:00:00Z', updated_at: '', trip_id: 't', day: '2027-03-27', title: 'a', time: null, place: '', notes: '', place_name: null, place_lat: null, place_lng: null, opening_hours: '', open_time: null, close_time: null, open_24h: false, duration_min: null, sort_order: null, seed_key: null, ...p })
const em = (title: string, lat: number, lng: number, p: Partial<ItineraryItem> = {}) => item({ title, place_lat: lat, place_lng: lng, ...p })
const hosp = { lat: -25.4296, lng: -49.2713 } // centro

describe('haversine e proximidade', () => {
  it('distância em linha reta conhecida (Barigui ao centro ≈ 4 km)', () => {
    const km = haversineKm(hosp, { lat: -25.4276, lng: -49.3098 })
    expect(km).toBeGreaterThan(3.5); expect(km).toBeLessThan(4.5)
    expect(haversineKm(hosp, hosp)).toBe(0)
  })
  it('ordena do mais perto ao mais longe (vizinho mais próximo) e só itens sem horário', () => {
    const itens = [
      em('longe', -25.4006, -49.3045), em('perto', -25.4276, -49.2725), em('meio', -25.4276, -49.3098),
      em('com horário', -25.43, -49.27, { time: '10:00' }), item({ title: 'sem local' }),
    ]
    expect(ordenarPorProximidade(itens, hosp)).toEqual(['perto', 'meio', 'longe', 'sem local'])
  })
  it('a ordenação nunca inclui itens com horário', () => expect(ordenarPorProximidade([em('a', -25.4, -49.3, { time: '09:00' })], hosp)).toEqual([]))
  it('sort_order define a ordem dos itens sem horário na tela', () => {
    const { semHorario } = ordenarDia([item({ title: 'b', sort_order: 1 }), item({ title: 'a', sort_order: 0 }), item({ title: 'c' })])
    expect(semHorario.map((i) => i.title)).toEqual(['a', 'b', 'c'])
  })
})

describe('"Fora do horário"', () => {
  const base = { open_24h: false, open_time: null, close_time: null, duration_min: null, time: null }
  it('24 horas nunca fica fora', () => expect(foraDoHorario({ ...base, open_24h: true, time: '03:00', duration_min: 120 })).toBe(false))
  it('fechamento às 18h: 14:30 + 2 h 30 termina às 17h e cabe; 16:30 + 2 h passa', () => {
    const f = { ...base, open_time: '10:00', close_time: '18:00' }
    expect(foraDoHorario({ ...f, time: '14:30', duration_min: 150 })).toBe(false)
    expect(foraDoHorario({ ...f, time: '16:30', duration_min: 120 })).toBe(true)
  })
  it('antes de abrir está fora', () => expect(foraDoHorario({ ...base, open_time: '09:00', close_time: '14:00', time: '08:30', duration_min: 60 })).toBe(true))
  it('sem horário do item ou sem funcionamento não avisa', () => {
    expect(foraDoHorario({ ...base, open_time: '09:00', close_time: '14:00' })).toBe(false)
    expect(foraDoHorario({ ...base, time: '23:00' })).toBe(false)
  })
})

describe('textos do item e do dia', () => {
  it('linha "Aberto 06h-20h, cerca de 2 h, cerca de 7 km da hospedagem em linha reta"', () => {
    const l = linhaDoItem(item({ open_time: '06:00', close_time: '20:00', duration_min: 120, place_lat: -25.37, place_lng: -49.3 }), hosp)
    expect(l).toMatch(/^Aberto 06h-20h, cerca de 2 h, cerca de \d+ km da hospedagem em linha reta$/)
  })
  it('sem hospedagem localizada não mostra distância', () => expect(linhaDoItem(item({ duration_min: 60, place_lat: -25.4, place_lng: -49.3 }), null)).toBe('Cerca de 1 h'))
  it('24 horas', () => expect(linhaDoItem(item({ open_24h: true }), null)).toBe('Aberto 24 horas'))
  it('total do dia em texto simples', () => {
    expect(totalPlanejado([item({ duration_min: 120 }), item({ duration_min: 90 }), item({ duration_min: 150 })])).toBe('cerca de 6 h de passeios')
    expect(totalPlanejado([item({})])).toBe('')
  })
  it('hospedagem usa o orçamento escolhido quando não há nome', () => {
    const t = { lodging_name: null, lodging_address: null, lodging_lat: null, lodging_lng: null }
    expect(hospedagemDaViagem(t, 'Hotel Centro').nome).toBe('Hotel Centro')
    expect(hospedagemDaViagem({ ...t, lodging_name: 'Pousada X', lodging_lat: 1, lodging_lng: 2 }, 'Hotel Centro')).toMatchObject({ nome: 'Pousada X', ponto: { lat: 1, lng: 2 } })
  })
})

describe('geocoding validado dentro da cidade', () => {
  it('aceita só resultado dentro do raio da cidade', () => {
    const r = [{ latitude: -23.55, longitude: -46.63 }, { latitude: -25.4276, longitude: -49.3098 }]
    expect(primeiroNaCidade(r, CENTRO_CURITIBA)).toEqual(r[1])
    expect(primeiroNaCidade([r[0]], CENTRO_CURITIBA)).toBeNull()
    expect(dentroDaCidade({ lat: -25.5, lng: -49.3 }, CENTRO_CURITIBA)).toBe(true)
  })
  it('as coordenadas do roteiro de Curitiba estão dentro da cidade', () => expect(coordenadasDaSementeValidas()).toBe(true))
})

describe('seed do roteiro de Curitiba', () => {
  it('período: 26 a 29 ok, 29 a 29 corrigir, outro não mexe', () => {
    expect(situacaoDoPeriodo({ start_date: '2027-03-26', end_date: '2027-03-29' })).toBe('ok')
    expect(situacaoDoPeriodo({ start_date: '2027-03-29', end_date: '2027-03-29' })).toBe('corrigir')
    expect(situacaoDoPeriodo({ start_date: '2027-04-01', end_date: '2027-04-03' })).toBe('outro')
  })
  it('cria os 6 itens nos dias certos, com os horários sugeridos', () => {
    const novos = itensParaSemear('t', 'ok', [])
    expect(novos).toHaveLength(6)
    expect(novos.map((n) => [n.day, n.time])).toEqual([['2027-03-26', null], ['2027-03-27', '09:30'], ['2027-03-27', '12:30'], ['2027-03-27', '14:30'], ['2027-03-28', '09:30'], ['2027-03-29', null]])
    expect(novos.find((n) => n.title.startsWith('Parque Barigui'))).toMatchObject({ open_24h: true, duration_min: 120 })
    expect(novos.find((n) => n.title.startsWith('Feira'))).toMatchObject({ open_time: '09:00', close_time: '14:00', duration_min: 180 })
  })
  it('é idempotente: rodar de novo não duplica e não toca no que existe', () => {
    const primeira = itensParaSemear('t', 'ok', []).map((n, i) => ({ ...n, id: String(i) }))
    expect(itensParaSemear('t', 'ok', primeira)).toEqual([])
    // se apaguei só um item semeado, só ele volta; itens meus (sem seed_key) não atrapalham
    const resto = [...primeira.slice(1), item({ title: 'meu item' })]
    expect(itensParaSemear('t', 'ok', resto)).toHaveLength(1)
    expect(SEMENTES_CURITIBA.map((s) => s.chave).length).toBe(new Set(SEMENTES_CURITIBA.map((s) => s.chave)).size)
  })
  it('em outro período, os itens vão para "Ideias" com o dia sugerido nas notas', () => {
    const novos = itensParaSemear('t', 'outro', [])
    expect(novos.every((n) => n.day === null)).toBe(true)
    expect(novos[1].notes).toMatch(/^Dia sugerido: sábado 27\/03\./)
    expect(ideias(novos.map((n, i) => ({ ...n, id: String(i), created_at: '', updated_at: '' })))).toHaveLength(6)
  })
})
