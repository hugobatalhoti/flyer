import { expect, it } from 'vitest'
import type { Trip } from './types'
import { agruparViagens } from './viagens'

const t = (name: string, start_date: string, status = 'planejando') => ({ name, start_date, status }) as Trip
const lista = [t('Foz', '2026-06-26', 'concluida'), t('Curitiba', '2027-03-26'), t('Natal', '2026-09-01', 'concluida'), t('Ilha', '2027-01-29', 'reservada')]
const nomes = (o: Parameters<typeof agruparViagens>[1], l = lista) => agruparViagens(l, o).map((g) => `${g.chave}:${g.viagens.map((x) => x.name).join()}`)

it('próximas e concluídas sempre separadas, cada uma na sua ordem', () => {
  expect(nomes({ ordem: 'data', mostrar: 'todas' })).toEqual(['proximas:Ilha,Curitiba', 'concluidas:Natal,Foz'])
  expect(nomes({ ordem: 'nome', mostrar: 'todas' })).toEqual(['proximas:Curitiba,Ilha', 'concluidas:Foz,Natal'])
  expect(nomes({ ordem: 'data', mostrar: 'concluidas' })).toEqual(['concluidas:Natal,Foz'])
  expect(nomes({ ordem: 'data', mostrar: 'todas' }, [lista[1]])).toEqual(['proximas:Curitiba'])
  expect(lista[0].name).toBe('Foz')
})
