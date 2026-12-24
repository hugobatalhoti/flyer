import { describe, expect, it } from 'vitest'
import { guiaDoDestino } from './catalogos/guias'
import { aplicarDiferenca, custosDoRoteiro } from './custosDoRoteiro'
import { combustivel, custoDoDia, trechosDoDia, uber } from './deslocamento'
import { montarBase, montarPlano, escolhaPadrao } from './simulacao'
import type { ItineraryItem } from './types'

const hotel = { lat: -25.43, lng: -49.27 }, botanico = { lat: -25.442, lng: -49.2389 }, mon = { lat: -25.4103, lng: -49.2673 }
const curitiba = { place: 'Curitiba', country_code: 'BR', state_code: 'PR', latitude: -25.43, longitude: -49.27 }
const base = montarBase(curitiba, guiaDoDestino(curitiba))
describe('deslocamento no destino', () => {
  it('soma hospedagem, pontos e volta; perto vai a pé; transporte incluso não conta', () => {
    expect(trechosDoDia([{ ponto: botanico }, { ponto: mon }], hotel)).toHaveLength(3)
    expect(trechosDoDia([{ ponto: { lat: -25.431, lng: -49.271 } }], hotel)).toHaveLength(0)
    expect(trechosDoDia([{ ponto: botanico, incluso: true }], hotel)).toHaveLength(0)
  })
  it('de carro é gasolina; sem carro é Uber, mais caro', () => {
    expect(combustivel(11)).toBe(7)
    expect(uber(1)).toBe(12)
    expect(uber(10)).toBeCloseTo(32.4, 5)
    const d = [{ ponto: botanico }, { ponto: mon }]
    expect(custoDoDia(d, hotel, true).valor).toBeLessThan(custoDoDia(d, hotel, false).valor)
  })
  it('na simulação, ônibus gasta mais para rodar lá do que o carro', () => {
    const p = (m: 'carro' | 'onibus') => montarPlano(base, escolhaPadrao(base, m, 'intermediario', 2), '2027-04-09', 'Curitiba').custos.local
    expect(p('carro')).toBeGreaterThan(0)
    expect(p('onibus')).toBeGreaterThan(p('carro') * 3)
  })
  it('tirar um passeio baixa ingresso e deslocamento; tirar uma refeição baixa a comida', () => {
    const e = escolhaPadrao(base, 'onibus', 'intermediario', 2)
    const antes = montarPlano(base, e, '2027-04-09', 'Curitiba').custos
    const sem = montarPlano(base, { ...e, tirados: ['Museu Oscar Niemeyer'] }, '2027-04-09', 'Curitiba').custos
    expect(antes.passeios - sem.passeios).toBe(72)
    expect(sem.passeios).toBeLessThan(antes.passeios)
    expect(montarPlano(base, { ...e, tirados: ['Jardim Botânico'] }, '2027-04-09', 'Curitiba').custos.local).toBeLessThan(antes.local)
    const semJantar = montarPlano(base, { ...e, tirados: ['Jantar perto da hospedagem'] }, '2027-04-09', 'Curitiba').custos
    expect(semJantar.comida).toBeLessThan(antes.comida)
  })
  it('no roteiro da viagem, a meta muda só pela diferença', () => {
    const item = (id: string, p: { lat: number; lng: number }, cost_info: ItineraryItem['cost_info'], time = '10:00') => ({ id, day: '2027-04-10', time, place_lat: p.lat, place_lng: p.lng, cost_info, seed_key: `sim:${id}`, sort_order: null }) as unknown as ItineraryItem
    const a = item('a', botanico, { valor: 0 }), b = item('b', mon, { valor: 36 }, '14:00'), r = item('r', hotel, { valor: 40, refeicao: true }, '20:00')
    const tudo = custosDoRoteiro([a, b, r], hotel, false)
    expect(tudo).toMatchObject({ passeios: 72, refeicoes: 80 })
    const x = aplicarDiferenca({ passeios: 100, alimentacao: 200, transporte: 50 }, tudo, custosDoRoteiro([a, r], hotel, false), 3)
    expect(x.custos.passeios).toBe(28)
    expect(x.diferenca).toBeLessThan(-72)
    expect(aplicarDiferenca({ passeios: 100 }, tudo, tudo, 3).diferenca).toBe(0)
  })
})
