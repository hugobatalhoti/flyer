// Números que rolam como um odômetro, no mesmo estilo do Painel de gestão (v3, numero-animado.tsx):
// cada dígito é uma coluna com a própria mola (rigidez 280, amortecimento 22, 45 ms entre colunas) e o "vai um" corre da direita para a esquerda.
//  - na primeira exibição, os dígitos rolam a partir do zero (quando o número entra na tela);
//  - ao mudar o valor, só rolam as colunas que mudaram: para cima se subiu, para baixo se desceu.
// A mola leva cerca de 700 ms para assentar. Com prefers-reduced-motion o valor final aparece direto.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { formatarMoeda } from '@/lib/finance'
import type { Currency } from '@/lib/types'
import { cn } from '@/lib/utils'

export type FormatoNumero = 'moeda' | 'inteiro' | 'percentual' | 'decimal'

/** Texto final em pt-BR. Exportado para teste e para quem precisa só do texto. */
export function formatarValor(valor: number, formato: FormatoNumero = 'moeda', opcoes: { moeda?: Currency; casas?: number } = {}): string {
  switch (formato) {
    case 'moeda': return formatarMoeda(valor, opcoes.moeda)
    case 'percentual': return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: opcoes.casas ?? 0 }).format(valor)}%`
    case 'decimal': return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: opcoes.casas ?? 1, maximumFractionDigits: opcoes.casas ?? 1 }).format(valor)
    default: return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(Math.round(valor))
  }
}

const RIGIDEZ = 280, AMORTECIMENTO = 22, ESCALONAR_MS = 45, ATRASO_INICIAL_MS = 120
const mod = (n: number, m: number) => ((n % m) + m) % m
const reduzir = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const numeroDe = (t: string) => Number(t.replace(/[^\d,-]/g, '').replace(',', '.'))

// Um único relógio para todas as colunas em movimento (a tela pode ter dezenas de números).
const andando = new Set<(dt: number) => boolean>()
let raf = 0, ultimo = 0
function relogio(agora: number) {
  const dt = Math.min((agora - ultimo) / 1000, 1 / 30); ultimo = agora
  for (const passo of [...andando]) if (!passo(dt)) andando.delete(passo)
  raf = andando.size ? requestAnimationFrame(relogio) : 0
}
function ligar(passo: (dt: number) => boolean) {
  andando.add(passo)
  if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(relogio) }
}

function Casa({ ch, ordem, direcao }: { ch: string; ordem: number; direcao: 1 | -1 }) {
  const digito = /^\d$/.test(ch)
  const caixa = useRef<HTMLSpanElement>(null)
  const nos = useRef<(HTMLSpanElement | null)[]>([])
  const m = useRef({ x: 0, v: 0, t: 0, pronto: false, espera: 0, passo: null as null | ((dt: number) => boolean) })

  const pintar = () => {
    const s = m.current
    const base = Math.floor(s.x)
    nos.current.forEach((n, k) => {
      if (!n) return
      const i = base - 1 + k
      const txt = String(mod(i, 10))
      if (n.textContent !== txt) n.textContent = txt
      n.style.transform = `translateY(${((i - s.x) * 100).toFixed(2)}%)`
      n.style.opacity = Math.max(0, 1 - Math.abs(i - s.x) * 0.8).toFixed(3)
    })
    if (caixa.current) { const b = Math.min(1.4, Math.abs(s.v) * 0.09); caixa.current.style.filter = b > 0.15 ? `blur(${b.toFixed(2)}px)` : 'none' }
  }
  const mover = (atraso: number) => {
    const s = m.current
    window.clearTimeout(s.espera)
    if (reduzir()) { s.x = s.t; s.v = 0; pintar(); return }
    const ir = () => {
      if (s.passo) return // já está andando: a mola só ganha um novo alvo
      s.passo = (dt) => {
        for (let k = 0; k < 4; k++) { const a = -RIGIDEZ * (s.x - s.t) - AMORTECIMENTO * s.v; s.v += (a * dt) / 4; s.x += (s.v * dt) / 4 }
        if (Math.abs(s.x - s.t) < 0.002 && Math.abs(s.v) < 0.02) { s.x = s.t; s.v = 0; pintar(); s.passo = null; return false }
        pintar(); return true
      }
      ligar(s.passo)
    }
    if (atraso > 0) s.espera = window.setTimeout(ir, atraso); else ir()
  }

  useLayoutEffect(() => {
    const s = m.current
    if (!digito) { s.pronto = false; return }
    const d = Number(ch)
    if (!s.pronto) { // primeira vez: rola do zero até o dígito (uma volta a mais, para sempre haver movimento)
      s.pronto = true; s.x = reduzir() ? d + 10 : 0; s.v = 0; s.t = d + 10
      pintar(); mover(ATRASO_INICIAL_MS + ordem * ESCALONAR_MS)
      return
    }
    const atual = mod(Math.round(s.t), 10)
    const passo = direcao > 0 ? mod(d - atual, 10) : -mod(atual - d, 10)
    if (!passo) return
    s.t += passo
    mover(ordem * ESCALONAR_MS)
  }, [ch, digito]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ao desmontar (ou no ciclo duplo do StrictMode) a coluna volta ao início: senão a 2ª execução achava que já tinha animado e ficava presa no zero.
  useLayoutEffect(() => () => { const s = m.current; window.clearTimeout(s.espera); if (s.passo) andando.delete(s.passo); s.passo = null; s.pronto = false }, [])

  if (!digito) {
    // sinais e separadores (R$, vírgula, ponto, %) entram subindo, na mesma cadência
    return <span key={ch} className="numero-entra" style={{ '--atraso': `${ATRASO_INICIAL_MS + ordem * ESCALONAR_MS}ms` } as CSSProperties}>{ch}</span>
  }
  return (
    <span ref={caixa} aria-hidden data-digito={ch} style={{ position: 'relative', display: 'inline-block', clipPath: 'inset(0)' }}>
      <span style={{ visibility: 'hidden' }}>{ch}</span>
      {[0, 1, 2, 3].map((k) => <span key={k} ref={(el) => { nos.current[k] = el }} style={{ position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center', willChange: 'transform, opacity' }} />)}
    </span>
  )
}

function Odometro({ texto, className }: { texto: string; className?: string }) {
  // Direção da rolagem: para cima se o número subiu, para baixo se desceu (estado derivado durante a renderização).
  const [estado, setEstado] = useState<{ texto: string; direcao: 1 | -1 }>({ texto, direcao: 1 })
  if (estado.texto !== texto) {
    const a = numeroDe(estado.texto), b = numeroDe(texto)
    setEstado({ texto, direcao: Number.isFinite(a) && Number.isFinite(b) && b < a ? -1 : 1 })
  }
  const letras = Array.from(texto)
  const n = letras.length
  return (
    <span className={className} role="text" aria-label={texto} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'pre' }}>
      {letras.map((ch, i) => <Casa key={n - 1 - i} ch={ch} ordem={n - 1 - i} direcao={estado.direcao} />)}
    </span>
  )
}

/** Só começa a rolar quando o número aparece na tela (sem IntersectionObserver, começa já). */
function useVisivel(): [React.RefObject<HTMLSpanElement | null>, boolean] {
  const ref = useRef<HTMLSpanElement>(null)
  const [visivel, setVisivel] = useState(() => typeof IntersectionObserver === 'undefined' || reduzir())
  useEffect(() => {
    if (visivel || !ref.current) return
    const obs = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisivel(true); obs.disconnect() } })
    obs.observe(ref.current)
    return () => obs.disconnect()
  }, [visivel])
  return [ref, visivel]
}

/**
 * Valor animado com formatação pt-BR e algarismos tabulares (a largura não treme).
 * Use em todo valor em R$, percentual e contador. No modo discreto os valores aparecem como "•".
 */
export function AnimatedNumber({ valor, formato = 'moeda', moeda, casas, className }: { valor: number; formato?: FormatoNumero; moeda?: Currency; casas?: number; className?: string }) {
  const texto = formatarValor(valor, formato, { moeda, casas })
  const [ref, visivel] = useVisivel()
  return (
    <span ref={ref} data-numero className={cn('tabular-nums', className)}>
      {visivel ? <Odometro texto={texto} /> : <span className="opacity-0" aria-label={texto} role="text">{texto}</span>}
    </span>
  )
}
