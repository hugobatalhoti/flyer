import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { IconButton } from '@/components/IconButton'
import type { MemoryPhoto } from '@/lib/types'
import { cn } from '@/lib/utils'
import { hashDe } from './cores'

const reduzir = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Varal de polaroids: as fotos penduradas numa corda, em uma fila que rola na horizontal (arrastar, rolar, setas ou teclado).
 * A foto do centro fica grande e reta; as vizinhas ficam menores e balançam para o lado, como penduradas.
 */
export function CarrosselPolaroid({ fotos, aoAbrir }: { fotos: MemoryPhoto[]; aoAbrir: (indice: number) => void }) {
  const rolagem = useRef<HTMLDivElement>(null)
  const itens = useRef<(HTMLDivElement | null)[]>([])
  const [ativo, setAtivo] = useState(0)
  const arrasto = useRef({ ativo: false, x: 0, rolou: 0, moveu: false })

  const aplicar = useCallback(() => {
    const el = rolagem.current
    if (!el) return
    const centro = el.scrollLeft + el.clientWidth / 2
    let melhor = 0, menor = Infinity
    itens.current.forEach((n, i) => {
      if (!n) return
      const d = (n.offsetLeft + n.offsetWidth / 2 - centro) / (n.offsetWidth + 24) // 0 = no centro, ±1 = vizinha
      const a = Math.min(Math.abs(d), 2)
      if (Math.abs(d) < menor) { menor = Math.abs(d); melhor = i }
      const inclinacao = reduzir() ? 0 : Math.max(-14, Math.min(14, d * 7))
      const escala = 1.04 - Math.min(a, 1.6) * 0.11
      n.style.transform = `rotate(${inclinacao.toFixed(2)}deg) scale(${escala.toFixed(3)})`
      n.style.opacity = String(Math.max(0.45, 1 - a * 0.22).toFixed(2))
      n.style.zIndex = String(10 - Math.round(a * 3))
    })
    setAtivo(melhor)
  }, [])

  useEffect(() => {
    aplicar()
    const el = rolagem.current
    if (!el) return
    let q = 0
    const ao = () => { cancelAnimationFrame(q); q = requestAnimationFrame(aplicar) }
    el.addEventListener('scroll', ao, { passive: true })
    const o = new ResizeObserver(ao)
    o.observe(el)
    return () => { el.removeEventListener('scroll', ao); o.disconnect(); cancelAnimationFrame(q) }
  }, [aplicar, fotos.length])

  const ir = useCallback((i: number, suave = true) => {
    const el = rolagem.current, n = itens.current[Math.max(0, Math.min(fotos.length - 1, i))]
    if (!el || !n) return
    el.scrollTo({ left: n.offsetLeft + n.offsetWidth / 2 - el.clientWidth / 2, behavior: suave && !reduzir() ? 'smooth' : 'auto' })
  }, [fotos.length])

  // Arrastar com o mouse (no toque, a rolagem nativa já funciona)
  const ponteiro = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const el = rolagem.current!
      arrasto.current = { ativo: true, x: e.clientX, rolou: el.scrollLeft, moveu: false }
      el.style.scrollSnapType = 'none'
    },
    onPointerMove: (e: React.PointerEvent) => {
      const a = arrasto.current
      if (!a.ativo) return
      const dx = e.clientX - a.x
      if (Math.abs(dx) > 5) a.moveu = true
      rolagem.current!.scrollLeft = a.rolou - dx
    },
    onPointerUp: () => {
      const a = arrasto.current
      if (!a.ativo) return
      a.ativo = false
      const el = rolagem.current!
      el.style.scrollSnapType = ''
      ir(ativo)
      window.setTimeout(() => { a.moveu = false }, 0)
    },
  }

  return (
    <div className="relative" role="group" aria-roledescription="carrossel" aria-label="Fotos do livro">
      {/* a corda */}
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-[22px] z-0 h-3 w-full" preserveAspectRatio="none" viewBox="0 0 100 4"><path d="M0 1 Q 50 3.4 100 1" fill="none" stroke="currentColor" strokeWidth=".5" vectorEffect="non-scaling-stroke" className="text-foreground/40" /></svg>
      <div ref={rolagem} tabIndex={0} {...ponteiro}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(ativo + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(ativo - 1) } else if (e.key === 'Home') { e.preventDefault(); ir(0) } else if (e.key === 'End') { e.preventDefault(); ir(fotos.length - 1) } }}
        className="flex cursor-grab snap-x snap-mandatory items-start gap-6 overflow-x-auto px-[calc(50%-7.5rem)] pt-5 pb-12 outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing sm:px-[calc(50%-8.5rem)] [&::-webkit-scrollbar]:hidden">
        {fotos.map((f, i) => {
          const h = hashDe(f.id)
          const base = (h - 0.5) * 5 // cada foto balança um pouco diferente
          return (
            <div key={f.id} ref={(n) => { itens.current[i] = n }} className="snap-center shrink-0" style={{ transformOrigin: '50% 0', transition: 'transform 120ms linear' }}
              aria-label={`Foto ${i + 1} de ${fotos.length}`}>
              <div className="polaroid-cai" style={{ '--i': Math.min(i, 8), '--base': `${base}deg`, '--sway': `${(1.2 + h * 1.6).toFixed(2)}deg`, '--dur': `${(3.6 + h * 2).toFixed(2)}s` } as CSSProperties}>
                <button type="button" onClick={() => { if (!arrasto.current.moveu) aoAbrir(i) }} aria-label={`Abrir foto ${i + 1}${f.caption ? `: ${f.caption}` : ''}`}
                  className={cn('polaroid group/pol relative block w-60 cursor-pointer bg-[#f7f3ea] p-3 pb-3 text-left text-[#2b2620] shadow-[0_10px_24px_-8px_rgba(0,0,0,.55)] outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-68', i === ativo && 'polaroid-ativa')}>
                  <span aria-hidden className="absolute -top-2 left-1/2 z-10 size-3.5 -translate-x-1/2 rounded-full bg-gradient-to-br from-[#e9d9a8] to-[#9a7d33] shadow-[0_2px_3px_rgba(0,0,0,.5)]" />
                  <img src={f.url} alt={f.caption || `Foto ${i + 1} do livro`} loading={i < 4 ? 'eager' : 'lazy'} draggable={false} className="aspect-[4/5] w-full bg-[#d9d2c3] object-cover select-none" />
                  <span className="mt-2.5 block min-h-9 px-0.5 font-serif text-[15px] leading-snug italic">{f.caption || <span className="text-[#2b2620]/35">Sem legenda</span>}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
      {fotos.length > 1 && (
        <div className="mt-1 flex items-center justify-center gap-3">
          <IconButton label="Foto anterior" variant="outline" disabled={ativo === 0} onClick={() => ir(ativo - 1)}><ChevronLeft aria-hidden /></IconButton>
          <p className="min-w-16 text-center text-sm text-muted-foreground tabular-nums" aria-live="polite">{ativo + 1} de {fotos.length}</p>
          <IconButton label="Próxima foto" variant="outline" disabled={ativo === fotos.length - 1} onClick={() => ir(ativo + 1)}><ChevronRight aria-hidden /></IconButton>
        </div>
      )}
    </div>
  )
}
