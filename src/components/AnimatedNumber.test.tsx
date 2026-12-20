import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AnimatedNumber, formatarValor } from './AnimatedNumber'
import { AnimatedText } from './AnimatedText'

const plano = (s: string) => s.replace(/\u00a0/g, ' ')
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('formatarValor (pt-BR)', () => {
  it('moeda em reais', () => expect(plano(formatarValor(1162.5))).toBe('R$ 1.162,50'))
  it('inteiro com milhar', () => expect(formatarValor(12345, 'inteiro')).toBe('12.345'))
  it('percentual', () => expect(formatarValor(42, 'percentual')).toBe('42%'))
  it('decimal com vírgula', () => expect(formatarValor(8.5, 'decimal')).toBe('8,5'))
})

function movimentoReduzido(reduzir: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduzir && q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }))
}
const digitosVisiveis = (c: HTMLElement) => [...c.querySelectorAll('[data-digito]')].map((d) => [...d.querySelectorAll('span')].filter((n) => n.style.opacity === '1').map((n) => n.textContent).join('')).join('')

describe('AnimatedNumber', () => {
  it('expõe o valor formatado para leitores de tela e usa algarismos tabulares', () => {
    movimentoReduzido(false)
    const { container } = render(<AnimatedNumber valor={1162} />)
    expect(plano(container.querySelector('[aria-label]')!.getAttribute('aria-label')!)).toBe('R$ 1.162,00')
    expect(container.firstElementChild!.className).toContain('tabular-nums')
  })
  it('com movimento reduzido mostra o valor final direto (sem rolar do zero)', () => {
    movimentoReduzido(true)
    const { container } = render(<AnimatedNumber valor={1162} formato="inteiro" />)
    expect(digitosVisiveis(container)).toBe('1162')
  })
  it('sem movimento reduzido começa no zero (vai rolar até o valor)', () => {
    movimentoReduzido(false)
    const { container } = render(<AnimatedNumber valor={1162} formato="inteiro" />)
    expect(digitosVisiveis(container)).toBe('0000')
  })
})

describe('AnimatedText', () => {
  it('guarda o texto completo para leitores de tela', () => {
    movimentoReduzido(false)
    const { container } = render(<h1><AnimatedText texto="Olá, Hugo" /></h1>)
    expect(container.querySelector('.sr-only')!.textContent).toBe('Olá, Hugo')
    expect(container.querySelectorAll('.letra-entra').length).toBe('Olá,Hugo'.length)
  })
  it('com movimento reduzido mostra o texto direto, sem letras animadas', () => {
    movimentoReduzido(true)
    const { container } = render(<h1><AnimatedText texto="Olá, Hugo" /></h1>)
    expect(container.querySelectorAll('.letra-entra').length).toBe(0)
    expect(container.textContent).toBe('Olá, Hugo')
  })
})
