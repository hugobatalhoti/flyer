import { expect, it } from 'vitest'
import type { Trip } from './types'
import { listarViagens } from './viagens'

const t = (name: string, start_date: string, status = 'planejando') => ({ name, start_date, status }) as Trip
const lista = [t('Foz', '2026-06-26', 'concluida'), t('Curitiba', '2027-03-26'), t('Natal', '2026-09-01', 'concluida'), t('Ilha', '2027-01-29', 'reservada')]
const nomes = (o: Parameters<typeof listarViagens>[1]) => listarViagens(lista, o).map((x) => x.name).join()

it('próximas primeiro, da mais perto; passadas depois, da mais recente', () => {
  expect(nomes({ ordem: 'data', mostrar: 'todas' })).toBe('Ilha,Curitiba,Natal,Foz')
  expect(nomes({ ordem: 'nome', mostrar: 'todas' })).toBe('Curitiba,Foz,Ilha,Natal')
  expect(nomes({ ordem: 'data', mostrar: 'proximas' })).toBe('Ilha,Curitiba')
  expect(nomes({ ordem: 'data', mostrar: 'passadas' })).toBe('Natal,Foz')
  expect(lista[0].name).toBe('Foz')
})
