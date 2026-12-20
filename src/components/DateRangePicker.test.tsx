import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Intervalo, proximaSelecao } from './DateRangePicker'

afterEach(cleanup)
const dia = (c: HTMLElement, iso: string) => c.querySelector<HTMLButtonElement>(`td[data-day="${iso}"] button`)!

describe('proximaSelecao', () => {
  it('1º clique grava só o início', () => expect(proximaSelecao(undefined, '2027-03-26')).toEqual({ inicio: '2027-03-26', fim: null }))
  it('2º clique fecha o intervalo', () => expect(proximaSelecao({ inicio: '2027-03-26', fim: '' }, '2027-03-29')).toEqual({ inicio: '2027-03-26', fim: '2027-03-29' }))
  it('2º clique antes do início inverte', () => expect(proximaSelecao({ inicio: '2027-03-29', fim: '' }, '2027-03-26')).toEqual({ inicio: '2027-03-26', fim: '2027-03-29' }))
  it('mesmo dia vale 1 dia', () => expect(proximaSelecao({ inicio: '2027-03-26', fim: '' }, '2027-03-26')).toEqual({ inicio: '2027-03-26', fim: '2027-03-26' }))
  it('3º clique recomeça', () => expect(proximaSelecao({ inicio: '2027-03-26', fim: '2027-03-29' }, '2027-04-02')).toEqual({ inicio: '2027-04-02', fim: null }))
})

describe.each([[false, '1 mês'], [true, '2 meses']])('seletor de período (desktop=%s, %s)', (desktop) => {
  const base = { inicio: '2027-03-10', fim: '2027-03-12' }

  it('clicar no 26 e depois no 29 resulta em 26 a 29 (4 dias, 3 noites)', () => {
    const ok = vi.fn()
    const { container } = render(<Intervalo valor={base} aoConfirmar={ok} desktop={desktop} />)
    fireEvent.click(dia(container, '2027-03-26'))
    expect(screen.getByText('Agora escolha o último dia')).toBeTruthy()
    fireEvent.click(dia(container, '2027-03-29'))
    expect(screen.getByText('26 mar 2027 - 29 mar 2027 (4 dias, 3 noites)')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(ok).toHaveBeenCalledWith({ inicio: '2027-03-26', fim: '2027-03-29' })
  })

  it('movimento do ponteiro entre o pressionar e o soltar não vira arrasto', () => {
    const ok = vi.fn()
    const { container } = render(<Intervalo valor={base} aoConfirmar={ok} desktop={desktop} />)
    const d26 = dia(container, '2027-03-26')
    fireEvent.pointerDown(d26); fireEvent.pointerMove(dia(container, '2027-03-27')); fireEvent.pointerUp(dia(container, '2027-03-27'))
    fireEvent.click(d26)
    fireEvent.click(dia(container, '2027-03-29'))
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(ok).toHaveBeenCalledWith({ inicio: '2027-03-26', fim: '2027-03-29' })
  })

  it('segundo clique antes do início inverte as pontas', () => {
    const ok = vi.fn()
    const { container } = render(<Intervalo valor={base} aoConfirmar={ok} desktop={desktop} />)
    fireEvent.click(dia(container, '2027-03-29')); fireEvent.click(dia(container, '2027-03-26'))
    fireEvent.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(ok).toHaveBeenCalledWith({ inicio: '2027-03-26', fim: '2027-03-29' })
  })
})

it('com dois meses não há dias repetidos (dias de fora desligados)', () => {
  const { container } = render(<Intervalo valor={{ inicio: '2027-03-10', fim: '2027-03-12' }} aoConfirmar={() => {}} desktop />)
  expect(container.querySelectorAll('td[data-day="2027-03-29"] button').length).toBe(1)
})
