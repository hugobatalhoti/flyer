import { RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { atualizarTudo } from '@/lib/data/atualizar'
import { cn } from '@/lib/utils'

const LIMITE = 64 // quanto puxar (px, já com resistência) para disparar

/** Há alguma região rolável entre o dedo e a página que ainda não está no topo? Então o gesto é dela. */
function rolavelAbaixoDoTopo(el: HTMLElement | null) {
  for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY
    if ((o === 'auto' || o === 'scroll') && n.scrollTop > 0) return true
  }
  return false
}

/**
 * Puxar para atualizar (celular): no topo da tela, puxar para baixo atualiza os dados (sem recarregar a página)
 * e procura uma versão nova do app. Fora do topo, a tela rola normalmente.
 */
export function PuxarParaAtualizar() {
  const [puxar, setPuxar] = useState(0)
  const [girando, setGirando] = useState(false)
  const [solto, setSolto] = useState(false)
  const valor = useRef(0)
  useEffect(() => {
    let y0 = 0, ativo = false
    const iniciar = (e: TouchEvent) => {
      const alvo = e.target as HTMLElement | null
      if (e.touches.length !== 1 || window.scrollY > 0 || document.documentElement.classList.contains('modal-aberto') || alvo?.closest('[data-zoom],[data-zoom-foto],[data-vaul-drawer],[role="dialog"],[role="menu"],input,textarea,[contenteditable="true"]') || rolavelAbaixoDoTopo(alvo)) return
      y0 = e.touches[0].clientY; ativo = true; setSolto(false)
    }
    const mover = (e: TouchEvent) => {
      if (!ativo) return
      const d = e.touches[0].clientY - y0
      if (d <= 0) { valor.current = 0; setPuxar(0); if (d < -8) ativo = false; return }
      valor.current = Math.min(d * 0.5, 96); setPuxar(valor.current)
    }
    const terminar = async () => {
      if (!ativo) return
      ativo = false; setSolto(true)
      if (valor.current >= LIMITE) {
        setGirando(true); setPuxar(LIMITE)
        try {
          const reg = await navigator.serviceWorker?.getRegistration()
          await Promise.all([atualizarTudo(), reg?.update().catch(() => undefined)])
        } finally { setGirando(false) }
      }
      valor.current = 0; setPuxar(0)
    }
    addEventListener('touchstart', iniciar, { passive: true })
    addEventListener('touchmove', mover, { passive: true })
    addEventListener('touchend', terminar)
    addEventListener('touchcancel', terminar)
    return () => { removeEventListener('touchstart', iniciar); removeEventListener('touchmove', mover); removeEventListener('touchend', terminar); removeEventListener('touchcancel', terminar) }
  }, [])
  return (
    <div className="ptr md:hidden" data-solto={solto || undefined} style={{ ['--ptr' as string]: puxar }} aria-hidden>
      <span className="grid size-10 place-items-center rounded-full border bg-background shadow-md">
        <RefreshCw className={cn('size-5 text-muted-foreground', girando && 'animate-spin')} style={girando ? undefined : { transform: `rotate(${puxar * 4}deg)` }} />
      </span>
    </div>
  )
}
