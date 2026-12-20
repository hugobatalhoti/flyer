import { useEffect, useRef, useState } from 'react'

/** Anima um número de 0 até o valor (250 ms). Sem animação se o usuário pediu menos movimento. */
export function useContador(alvo: number, ms = 250) {
  const reduzido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [v, setV] = useState(reduzido ? alvo : 0)
  const atual = useRef(v)
  useEffect(() => {
    if (reduzido) return
    const de = atual.current, ini = performance.now()
    let raf = 0
    const passo = (t: number) => {
      const p = Math.min(1, (t - ini) / ms)
      atual.current = de + (alvo - de) * (1 - (1 - p) ** 3)
      setV(atual.current)
      if (p < 1) raf = requestAnimationFrame(passo)
    }
    raf = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf)
  }, [alvo, ms, reduzido])
  return reduzido ? alvo : v
}
