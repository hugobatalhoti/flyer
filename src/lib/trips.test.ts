import { describe, expect, it } from 'vitest'
import { proximaViagem, viagemAtiva } from './trips'
import type { Trip } from './types'

const t = (id: string, status: Trip['status'], start_date: string, end_date: string) => ({ id, status, start_date, end_date }) as Trip

describe('viagem ativa', () => {
  const lista = [t('passada', 'concluida', '2026-01-01', '2026-01-10'), t('chile', 'reservada', '2027-07-10', '2027-07-24'), t('bonito', 'planejando', '2027-10-01', '2027-10-05')]
  it('sem viagem em curso, é a próxima', () => expect(viagemAtiva(lista, '2027-03-01')?.id).toBe('chile'))
  it('durante a viagem, é ela mesma', () => expect(viagemAtiva(lista, '2027-07-15')?.id).toBe('chile'))
  it('ignora as concluídas e já terminadas', () => expect(proximaViagem(lista, '2027-08-01')?.id).toBe('bonito'))
  it('sem nada pela frente, não há viagem ativa', () => expect(viagemAtiva([lista[0]], '2027-01-01')).toBeUndefined())
})
