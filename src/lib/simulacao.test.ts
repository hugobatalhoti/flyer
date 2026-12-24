import { describe, expect, it } from 'vitest'
import { guiaDoDestino, guias } from './catalogos/guias'
import { countTripDays } from './datas'
import { linksDeHospedagem, linksDeTransporte } from './links'
import { totalDaMeta } from './metaCustos'
import { diasDosPontos } from './pontos'
import { distribuirDias, escolhaPadrao, idaSugerida, mesDaEpoca, montarBase, montarPlano, noitesDoRitmo, noitesParaTudo, simular, viagemDoTrecho } from './simulacao'

const lugar = (place: string, country_code: string, latitude: number, longitude: number, state_code: string | null = null) => ({ place, country_code, latitude, longitude, state_code })
const santiago = lugar('Santiago', 'CL', -33.45, -70.67), curitiba = lugar('Curitiba', 'BR', -25.43, -49.27, 'PR')
const base = (d: typeof santiago) => montarBase(d, guiaDoDestino(d))

describe('simulação', () => {
  it('compara carro, ônibus e avião, com a recomendada primeiro', () => {
    const o = simular(base(curitiba), '2027-08-10', 'Curitiba')
    expect(o.map((x) => x.escolha.meio).sort()).toEqual(['aviao', 'carro', 'onibus'])
    expect(o[0].escolha.meio).toBe('carro')
  })
  it('longe demais para dirigir: o carro sai da comparação', () => {
    const b = base(santiago)
    expect(b.meios.carro).toBeUndefined()
    expect(b.carroLonge).toBe(2049)
    const o = simular(b, '2027-07-10', 'Santiago')
    expect(o).toHaveLength(3)
    expect(o[0].escolha.meio).toBe('aviao')
  })
  it('gasolina: 11 km por litro a R$ 7, ida e volta, arredondada para cima', () => {
    expect(base(curitiba).meios.carro!.referencia).toBe(550) // 852 km / 11 × 7 = 542,18
  })
  it('noites combinadas pelo casal', () => {
    const n = (d: typeof santiago) => (['essencial', 'completo', 'folga'] as const).map((r) => noitesDoRitmo(base(d), '2027-07-10', r))
    expect(n(santiago)).toEqual([2, 3, 4])
    expect(n(curitiba)).toEqual([1, 2, 3])
    expect(n(lugar('Paraty', 'BR', -23.22, -44.71, 'RJ'))).toEqual([2, 3, 4])
  })
  it('viagem curta aproveita a tarde da chegada e a manhã da volta', () => {
    const p = simular(base(curitiba), '2027-04-09', 'Curitiba')[0].plano
    expect(p.dias).toHaveLength(3)
    for (const d of p.dias) expect(d.itens.some((x) => x.lugar), d.data).toBe(true)
  })
  it('além-mar: só avião, em três padrões de hospedagem', () => {
    const o = simular(montarBase(lugar('Paris', 'FR', 48.86, 2.35)), '2027-08-10', 'Paris')
    expect(o.map((x) => x.escolha.meio)).toEqual(['aviao', 'aviao', 'aviao'])
    expect(new Set(o.map((x) => x.escolha.padrao)).size).toBe(3)
  })
  it('Santiago: neve só no inverno, e cabe tudo em sete noites', () => {
    const b = base(santiago)
    expect(noitesParaTudo(b, '2027-08-10')).toBe(7)
    expect(noitesParaTudo(b, '2027-11-10')).toBe(6)
    const p = simular(b, '2027-08-10', 'Santiago')[0].plano
    expect(p.dias).toHaveLength(4)
    expect(p.deFora.length).toBeGreaterThan(0)
    expect(p.dias.map((d) => d.titulo)).toContain('Neve em Valle Nevado e Farellones')
    expect(montarPlano(b, escolhaPadrao(b, 'aviao', 'intermediario', 7), '2027-08-10', 'Santiago').deFora).toEqual([])
  })
  it('o roteiro cobre todos os dias, sem horários repetidos nem fora de ordem', () => {
    for (const g of guias) for (const meio of ['carro', 'onibus', 'aviao'] as const) for (const n of [1, 2, 3, 4]) {
      const b = montarBase({ latitude: g.dias[0].itens[0].lat, longitude: g.dias[0].itens[0].lng, country_code: g.pais }, g)
      if (!b.meios[meio]) continue
      const p = montarPlano(b, escolhaPadrao(b, meio, 'intermediario', n), '2027-06-10', g.lugar)
      expect(p.dias.length, `${g.lugar} ${meio}`).toBe(countTripDays(p.inicio, p.fim).dias)
      for (const d of p.dias) { const h = d.itens.map((x) => x.hora); expect(h, `${g.lugar} ${meio} ${d.data}`).toEqual([...new Set(h)].sort()) }
    }
  })
  it('a meta criada fecha com o total mostrado', () => {
    const o = simular(base(curitiba), '2027-04-10', 'Curitiba')[0].plano
    expect(totalDaMeta(o.meta.antes, o.meta.naViagem, countTripDays(o.inicio, o.fim).dias)).toBeCloseTo(o.custos.total, 2)
  })
  it('evita o dia em que a atração fecha e prefere o domingo para a feira', () => {
    const datas = ['2027-04-11', '2027-04-12', '2027-04-13', '2027-04-14'] // domingo a quarta
    const r = distribuirDias(guiaDoDestino(curitiba)!.dias, datas, false).map((x) => x.dia!.titulo)
    expect(r[0]).toBe('Centro histórico')
    expect(r[1]).toBe('Trem para Morretes')
    expect(new Set(r).size).toBe(4)
  })
  it('São Luís curto mantém os traslados de ida e de volta', () => {
    const g = guias.find((x) => x.lugar === 'São Luís')!
    const r = distribuirDias(g.dias, ['2027-06-11', '2027-06-12', '2027-06-13'], true).map((x) => x.dia!.titulo)
    expect(r).toEqual(['Ida para Barreirinhas', 'Lagoas dos Lençóis', 'Volta para São Luís'])
  })
  it('estrada longa é dividida em até 12 horas por dia', () => {
    expect(viagemDoTrecho('carro', 2049, false)).toMatchObject({ dias: 2, dormidas: 2 })
    expect(viagemDoTrecho('carro', 297, false)).toMatchObject({ dias: 0, dormidas: 0 })
  })
  it('voo longo volta mais cedo para não virar a noite', () => {
    expect(viagemDoTrecho('aviao', 583, true)).toMatchObject({ saida: 720, dias: 0 })
  })
  it('mês vem da época ideal escrita no destino', () => {
    expect(mesDaEpoca('Março a maio (outono)')).toBe(3)
    expect(mesDaEpoca('julho')).toBe(7)
    expect(mesDaEpoca('')).toBeUndefined()
  })
  it('data sugerida deixa ao menos 60 dias', () => {
    expect(idaSugerida('2026-12-24', 8)).toBe('2027-08-10')
    expect(idaSugerida('2026-12-24', 2)).toBe('2028-02-10')
  })
  it('Santiago do Chile não se confunde com Santiago, RS; nem Bonito, MS com Bonito, PE', () => {
    expect(guiaDoDestino(lugar('Santiago', 'BR', -29, -54, 'RS'))).toBeUndefined()
    expect(guiaDoDestino(lugar('Bonito', 'BR', -8, -35, 'PE'))).toBeUndefined()
    expect(guiaDoDestino(lugar('São Luís (Maranhão)', 'BR', -2.5, -44.3))?.aeroporto).toBe('SLZ')
  })
  it('links já saem com datas e duas pessoas', () => {
    const d = { ...curitiba, pais: 'Brasil' }
    expect(linksDeTransporte('onibus', d, '2027-04-10', '2027-04-14')[0].url).toContain('maringa-pr/curitiba-pr?departureDate=2027-04-10')
    expect(linksDeHospedagem(d, '2027-04-10', '2027-04-14').every((l) => l.url.includes('2027-04-10') && l.url.includes('2027-04-14') && /adults=2/.test(l.url))).toBe(true)
  })
  it('roteiro automático: só lugares de visita, no máximo três por dia', () => {
    const p = (nome: string, tipos: string[], fama: number, lat = 0) => ({ nome, tipos, fama, lat, lng: 0 })
    const r = diasDosPontos([p('Estádio', ['Q483110'], 90), p('Museu', ['Q33506'], 50), p('Praça', ['Q174782'], 40), p('Igreja', ['Q16970'], 30), p('Obelisco', ['Q170980'], 20)])
    expect(r.flatMap((d) => d.itens.map((x) => x.titulo)).sort()).toEqual(['Igreja', 'Museu', 'Obelisco', 'Praça'])
    expect(Math.max(...r.map((d) => d.itens.length))).toBe(3)
  })
})
