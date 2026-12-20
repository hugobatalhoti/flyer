import { describe, expect, it } from 'vitest'
import { contarFiltros, destinosDisponiveis, filtrarDestinos, filtrosVazios, mesesDaEpoca, rotuloLugar, statusAutomatico, temFiltroAtivo } from './destinos'
import type { Destination, Trip } from './types'

const d = (id: string, place: string, over: Partial<Destination> = {}) => ({ id, place, country_code: 'BR', status: 'sonho', ideal_season: '', estimated_budget: null, notes: '', status_anterior: null, ...over }) as Destination
const lista = [
  d('1', 'Bonito', { ideal_season: 'maio a setembro', estimated_budget: 4000 }),
  d('2', 'Santiago', { country_code: 'CL', status: 'planejando', ideal_season: 'julho (neve)', estimated_budget: 7000 }),
  d('3', 'Paraty', { status: 'reservado', ideal_season: 'dez a fev', estimated_budget: 2500, notes: 'Festa literária' }),
  d('4', 'Gramado', { status: 'visitado', ideal_season: 'julho', estimated_budget: 3000 }),
]
const nomes = (r: Destination[]) => r.map((x) => x.place)

describe('filtros de destinos', () => {
  it('por padrão mostra só os ativos (sonho, planejando, reservado)', () => {
    expect(nomes(filtrarDestinos(lista, filtrosVazios))).toEqual(['Bonito', 'Paraty', 'Santiago'])
  })
  it('os visitados aparecem ao marcar o status "Visitado"', () => {
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, status: ['visitado'] }))).toEqual(['Gramado'])
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, status: ['visitado', 'sonho'] }))).toEqual(['Bonito', 'Gramado'])
  })
  it('por país', () => { expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, pais: 'CL' }))).toEqual(['Santiago']) })
  it('por mês da época ideal, inclusive intervalos que viram o ano', () => {
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, mes: '6' }))).toEqual(['Bonito', 'Santiago']) // julho
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, mes: '0' }))).toEqual(['Paraty']) // janeiro dentro de "dez a fev"
  })
  it('busca por nome ou nota, sem diferenciar acento ou maiúscula', () => {
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, busca: 'SÃO' }))).toEqual([])
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, busca: 'festa' }))).toEqual(['Paraty'])
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, busca: 'bonito' }))).toEqual(['Bonito'])
  })
  it('ordenação por nome, orçamento e época', () => {
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, ordem: 'orcamento' }))).toEqual(['Paraty', 'Bonito', 'Santiago'])
    expect(nomes(filtrarDestinos(lista, { ...filtrosVazios, ordem: 'epoca' }))).toEqual(['Paraty', 'Bonito', 'Santiago'])
  })
  it('"limpar filtros" só aparece com algo ativo', () => {
    expect(temFiltroAtivo(filtrosVazios)).toBe(false)
    expect(temFiltroAtivo({ ...filtrosVazios, busca: 'x' })).toBe(true)
  })
  it('lê meses em vários formatos', () => {
    expect(mesesDaEpoca('jun/jul')).toEqual([5, 6])
    expect(mesesDaEpoca('Março')).toEqual([2])
    expect(mesesDaEpoca('o ano todo')).toEqual([])
  })
})

const viagem = (id: string, destino: string | null, over: Partial<Trip> = {}) => ({ id, destination_id: destino, status: 'planejando', start_date: '2027-03-01', end_date: '2027-03-10', ...over }) as Trip
const HOJE = '2026-12-20'
const aplicar = (ds: Destination[], vs: Trip[]) => statusAutomatico(ds, vs, HOJE).reduce((acc, p) => acc.map((x) => (x.id === p.id ? { ...x, ...p.patch } : x)), ds)

describe('status automático do destino', () => {
  it('criar a viagem leva o destino a "planejando"', () => {
    const r = aplicar([d('1', 'Bonito')], [viagem('v', '1')])
    expect(r[0]).toMatchObject({ status: 'planejando', status_anterior: 'sonho' })
  })
  it('viagem concluída (marcada ou com data final passada) leva a "visitado"', () => {
    expect(aplicar([d('1', 'A')], [viagem('v', '1', { status: 'concluida' })])[0].status).toBe('visitado')
    expect(aplicar([d('1', 'A')], [viagem('v', '1', { end_date: '2026-12-01' })])[0].status).toBe('visitado')
  })
  it('é idempotente: rodar de novo não muda nada', () => {
    const uma = aplicar([d('1', 'A')], [viagem('v', '1', { status: 'concluida' })])
    expect(statusAutomatico(uma, [viagem('v', '1', { status: 'concluida' })], HOJE)).toEqual([])
  })
  it('excluir a viagem devolve o status anterior', () => {
    const planejando = aplicar([d('1', 'A')], [viagem('v', '1')])
    const volta = aplicar(planejando, [])
    expect(volta[0]).toMatchObject({ status: 'sonho', status_anterior: null })
    const visitado = aplicar([d('1', 'A', { status: 'reservado' })], [viagem('v', '1', { status: 'concluida' })])
    expect(aplicar(visitado, [])[0].status).toBe('reservado')
  })
  it('viagem que deixa de estar concluída volta ao planejamento', () => {
    const visitado = aplicar([d('1', 'A')], [viagem('v', '1', { status: 'concluida' })])
    expect(aplicar(visitado, [viagem('v', '1', { status: 'planejando' })])[0].status).toBe('planejando')
  })
  it('destino visitado à mão, sem viagem ligada, não é mexido', () => {
    expect(statusAutomatico([d('1', 'A', { status: 'visitado' })], [], HOJE)).toEqual([])
  })
})

describe('destinos disponíveis para nova viagem', () => {
  it('lista só os não visitados, com o da viagem em edição sempre presente', () => {
    expect(nomes(destinosDisponiveis(lista))).toEqual(['Bonito', 'Paraty', 'Santiago'])
    expect(nomes(destinosDisponiveis(lista, '4'))).toEqual(['Bonito', 'Gramado', 'Paraty', 'Santiago'])
  })
})

describe('botão Filtrar e rótulo do lugar', () => {
  it('conta só status, país e época (a ordenação não conta)', () => {
    expect(contarFiltros(filtrosVazios)).toBe(0)
    expect(contarFiltros({ ...filtrosVazios, status: ['sonho', 'visitado'], pais: 'CL', mes: '6', ordem: 'orcamento' })).toBe(4)
  })
  it('mostra o estado junto à cidade só no Brasil', () => {
    expect(rotuloLugar({ place: 'Paraty', state_code: 'RJ' })).toBe('Paraty, RJ')
    expect(rotuloLugar({ place: 'Santiago', state_code: null })).toBe('Santiago')
  })
})
