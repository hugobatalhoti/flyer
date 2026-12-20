import { describe, expect, it } from 'vitest'
import { diasDoPeriodo, foraDoPeriodo, ordenarDia } from './itinerary'
import type { ItineraryItem } from './types'

const it_ = (p: Partial<ItineraryItem>): ItineraryItem => ({ id: p.title ?? 'x', created_at: '2027-01-01T00:00:00Z', updated_at: '', trip_id: 't', day: '2027-07-02', title: 'a', time: null, place: '', notes: '', place_name: null, place_lat: null, place_lng: null, opening_hours: '', open_time: null, close_time: null, open_24h: false, duration_min: null, sort_order: null, seed_key: null, ...p })

describe('roteiro', () => {
  it('gera só os dias do período, do primeiro ao último', () => {
    expect(diasDoPeriodo('2027-07-30', '2027-08-02')).toEqual(['2027-07-30', '2027-07-31', '2027-08-01', '2027-08-02'])
    expect(diasDoPeriodo('2027-07-01', '2027-07-01')).toEqual(['2027-07-01'])
  })
  it('fim antes do início não gera calendário gigante', () => expect(diasDoPeriodo('2027-07-05', '2027-07-01')).toEqual(['2027-07-05']))
  it('ordena por horário e deixa os sem horário depois', () => {
    const { comHorario, semHorario } = ordenarDia([
      it_({ title: 'jantar', time: '20:00' }), it_({ title: 'museu' }), it_({ title: 'café', time: '08:30' }), it_({ title: 'caminhar', created_at: '2027-01-02T00:00:00Z' }),
    ])
    expect(comHorario.map((i) => i.title)).toEqual(['café', 'jantar'])
    expect(semHorario.map((i) => i.title)).toEqual(['museu', 'caminhar'])
  })
  it('separa os itens que ficaram fora do novo período', () => {
    const dias = diasDoPeriodo('2027-07-02', '2027-07-03')
    const fora = foraDoPeriodo([it_({ title: 'dentro' }), it_({ title: 'fora', day: '2027-07-09' })], dias)
    expect(fora.map((i) => i.title)).toEqual(['fora'])
  })
})
