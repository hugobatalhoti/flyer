import { describe, expect, it } from 'vitest'
import { bilheteUnico, BUSCAS_POR_DIA, chaveDoAviso, escolherAlertas, filtroDeEscalas, lerResposta, motivoDoAviso, planejarBuscas, podeAvisar, precoNormal, textoEscalas, vooBom } from './alertaPassagem'

const trecho = (airline = 'LATAM', extensions: string[] = []) => ({ airline, extensions })
const voo = (price: number, esperas: number[] = [120], total = 800) => ({ price, total_duration: total, flights: [...esperas.map(() => trecho()), trecho()], layovers: esperas.map((duration) => ({ duration })) })

describe('vigia de passagens', () => {
  it('só considera voos bons: até 2 escalas, sem espera longa e sem autotransferência', () => {
    expect(vooBom(voo(4000))).toBe(true)
    expect(vooBom(voo(4000, [90, 90]))).toBe(true)
    expect(vooBom(voo(4000, [60, 60, 60]))).toBe(false)
    expect(vooBom(voo(4000, [60, 60]), 1)).toBe(false)
    expect(vooBom(voo(4000, [301], 2000))).toBe(false)
    expect(vooBom(voo(4000, [250, 250], 800))).toBe(false)
    expect(vooBom({ ...voo(4000), extensions: ['Self transfer'] })).toBe(false)
    expect(vooBom({ price: 4000, flights: [trecho('Gol', ['Autotransferência em São Paulo']), trecho()] })).toBe(false)
  })
  it('a passagem barata e ruim não esconde o preço das boas', () => {
    const r = lerResposta({ best_flights: [voo(4900), voo(4650), voo(3900, [900], 2000)], other_flights: [voo(3000)], price_insights: { typical_price_range: [4600, 5000] } })
    expect(r).toMatchObject({ preco: 4650, normal: 4800, companhia: 'LATAM', escalas: 1 })
    expect(lerResposta({ best_flights: [voo(3000, [900], 2000)] })).toBeNull()
    expect(lerResposta({ best_flights: [voo(3000)], price_insights: { typical_price_range: [690], price_history: [[1]] } })!.normal).toBeNull()
  })
  it('exemplo de Bariloche: normal de R$ 9.300 a 10.000 para o casal, avisa perto de 8.000', () => {
    const normal = precoNormal([4650, 4700, 4750, 4825, 4900, 4950, 5000])!
    expect(normal * 2).toBe(9650)
    expect([9300, 8900, 8500].map((casal) => motivoDoAviso(casal / 2, normal, 0))).toEqual([null, null, null])
    expect([8000, 6000].map((casal) => motivoDoAviso(casal / 2, normal, 0))).toEqual(['abaixo', 'abaixo'])
    expect(motivoDoAviso(4400, normal, 4500)).toBe('meta')
  })
  it('sem saber o normal, não avisa; na primeira semana usa o do Google Voos', () => {
    expect(motivoDoAviso(100, precoNormal([4650]), 0)).toBeNull()
    expect(precoNormal([4650], 4800)).toBe(4800)
  })
  it('não repete o aviso: só se cair mais 8% ou depois de 30 dias', () => {
    const ja = [chaveDoAviso('a', 4000, '2027-03-02')]
    expect(podeAvisar([], 'a', 4000, '2027-03-03')).toBe(true)
    expect(podeAvisar(ja, 'a', 3900, '2027-03-03')).toBe(false)
    expect(podeAvisar(ja, 'a', 3600, '2027-03-03')).toBe(true)
    expect(podeAvisar(ja, 'a', 4000, '2027-04-01')).toBe(true)
    expect(podeAvisar(ja, 'b', 4000, '2027-03-03')).toBe(true)
  })
  it('confere na compra se é um bilhete único', () => {
    expect(bilheteUnico({ booking_options: [{ separate_tickets: true }] })).toBe(false)
    expect(bilheteUnico({ booking_options: [{ separate_tickets: true }, { together: { price: 1 } }] })).toBe(true)
    expect(bilheteUnico({})).toBeNull()
  })
  it('escalas: filtro da busca e texto', () => {
    expect([null, 0, 1].map(filtroDeEscalas)).toEqual(['3', '1', '2'])
    expect([null, 0, 1, 2].map(textoEscalas)).toEqual(['', 'voo direto', '1 escala', '2 escalas'])
  })
  it('consulta as datas do alerta e usa a sobra nos dias próximos, dentro do plano grátis', () => {
    expect((BUSCAS_POR_DIA + 2) * 31).toBeLessThanOrEqual(250)
    const al = { id: 'a', window_start: '2027-07-10', window_end: '2027-07-14' }
    const b = planejarBuscas([al], [], '2027-03-02')
    expect(b).toHaveLength(6)
    expect(b[0]).toMatchObject({ ida: '2027-07-10', volta: '2027-07-14', dasDatas: true })
    expect(b.slice(1, 3).map((x) => [x.ida, x.volta])).toEqual([['2027-07-09', '2027-07-13'], ['2027-07-11', '2027-07-15']])
    const varios = ['a', 'b', 'c'].map((id) => ({ ...al, id }))
    const dia1 = planejarBuscas(varios, [], '2027-03-02')
    expect(dia1.filter((x) => x.dasDatas)).toHaveLength(3)
    // no dia seguinte, os que ficaram sem consulta vêm antes
    const vistos = dia1.map((x) => ({ watch_id: x.alerta.id, observed_on: '2027-03-02', departure_on: x.dasDatas ? null : x.ida }))
    expect(planejarBuscas(varios, vistos, '2027-03-03').slice(3).every((x) => !vistos.some((v) => v.watch_id === x.alerta.id && v.departure_on === x.ida))).toBe(true)
    expect(planejarBuscas([al], [], '2027-07-10')).toEqual([])
  })
  it('viagens futuras, as há mais tempo sem consulta primeiro', () => {
    const a = (id: string, window_start = '2027-08-10') => ({ id, window_start })
    expect(escolherAlertas([a('hoje'), a('antigo'), a('nunca'), a('passou', '2027-01-01')], { hoje: '2027-03-02', antigo: '2027-02-20' }, '2027-03-02').map((x) => x.id)).toEqual(['nunca', 'antigo'])
    expect(escolherAlertas(Array.from({ length: 20 }, (_, n) => a(String(n))), {}, '2027-03-02')).toHaveLength(BUSCAS_POR_DIA)
  })
})
