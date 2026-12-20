import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { miniaturaDe, removerFotoDoLivro } from '@/lib/data/recordacoes'
import { memoryPhotos } from '@/lib/data/store'
import type { MemoryPhoto } from '@/lib/types'
import { cn } from '@/lib/utils'

/**
 * Fotos do livro em faixa horizontal grande: deslize com encaixe (snap) no celular, setas e teclado no desktop.
 * Tocar numa foto abre o visualizador em tela cheia.
 */
export function CarrosselDeFotos({ fotos, aoAbrir }: { fotos: MemoryPhoto[]; aoAbrir: (indice: number) => void }) {
  const faixa = useRef<HTMLUListElement>(null)
  const [atual, setAtual] = useState(0)
  const passo = () => { const el = faixa.current, f = el?.firstElementChild as HTMLElement | undefined; return f ? f.offsetWidth + 12 : 0 }
  const rolou = () => { const p = passo(); if (p) setAtual(Math.min(fotos.length - 1, Math.max(0, Math.round((faixa.current?.scrollLeft ?? 0) / p)))) }
  const ir = (d: number) => faixa.current?.scrollBy({ left: d * passo(), behavior: 'smooth' })
  return (
    <div className="relative" role="region" aria-roledescription="carrossel" aria-label="Fotos do livro" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); ir(1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(-1) } }}>
      <ul ref={faixa} onScroll={rolou} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0 [&::-webkit-scrollbar]:hidden">
        {fotos.map((f, i) => (
          <li key={f.id} className="aspect-[4/3] w-[88%] shrink-0 snap-center md:w-[min(44rem,82%)] md:snap-start">
            <button type="button" onClick={() => aoAbrir(i)} aria-label={`Abrir a foto ${i + 1} de ${fotos.length}${f.caption ? `: ${f.caption}` : ''}`}
              className="group block size-full cursor-pointer overflow-hidden rounded-2xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <img src={i < 3 ? f.url : miniaturaDe(f)} alt={f.caption || `Foto ${i + 1}`} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" draggable={false}
                className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
                onError={(e) => { if (e.currentTarget.src !== f.url) e.currentTarget.src = f.url }} />
            </button>
          </li>
        ))}
      </ul>
      <p className="pointer-events-none absolute right-3 bottom-4 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white tabular-nums backdrop-blur max-md:right-6" aria-live="polite">{atual + 1} / {fotos.length}</p>
      {fotos.length > 1 && (<>
        <IconButton label="Foto anterior" variant="secondary" className={cn('absolute top-1/2 left-2 size-11 -translate-y-1/2 rounded-full shadow max-md:hidden', atual === 0 && 'invisible')} onClick={() => ir(-1)}><ChevronLeft aria-hidden /></IconButton>
        <IconButton label="Próxima foto" variant="secondary" className={cn('absolute top-1/2 right-2 size-11 -translate-y-1/2 rounded-full shadow max-md:hidden', atual >= fotos.length - 1 && 'invisible')} onClick={() => ir(1)}><ChevronRight aria-hidden /></IconButton>
      </>)}
    </div>
  )
}

/** Foto com zoom próprio: pinça (celular), roda do mouse e duplo toque/clique. Com zoom 1, o deslize troca de foto. */
function ImagemComZoom({ foto, alt, aoDeslizar }: { foto: MemoryPhoto; alt: string; aoDeslizar: (direcao: 1 | -1) => void }) {
  const [t, setT] = useState({ z: 1, x: 0, y: 0 })
  const [gesto, setGesto] = useState(false)
  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const ini = useRef<{ x: number; y: number; t: number } | null>(null)
  const distAntes = useRef(0)
  const ultimoToque = useRef(0)
  const dist = () => { const [a, b] = [...ponteiros.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  const limitaZ = (z: number) => Math.min(5, Math.max(1, z))

  function descer(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    setGesto(true)
    if (ponteiros.current.size === 1) {
      ini.current = { x: e.clientX, y: e.clientY, t: Date.now() }
      if (Date.now() - ultimoToque.current < 280) { setT((a) => (a.z > 1 ? { z: 1, x: 0, y: 0 } : { z: 2.5, x: 0, y: 0 })); ultimoToque.current = 0 } else ultimoToque.current = Date.now()
    }
    if (ponteiros.current.size === 2) { distAntes.current = dist(); ini.current = null }
  }
  function mover(e: React.PointerEvent) {
    const p = ponteiros.current.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ponteiros.current.size === 2) { const d = dist(); if (distAntes.current) setT((a) => { const z = limitaZ(a.z * (d / distAntes.current)); return z === 1 ? { z, x: 0, y: 0 } : { ...a, z } }); distAntes.current = d }
    else if (ponteiros.current.size === 1) setT((a) => (a.z > 1 ? { ...a, x: a.x + dx, y: a.y + dy } : a))
  }
  function subir(e: React.PointerEvent) {
    const eraUm = ponteiros.current.size === 1
    ponteiros.current.delete(e.pointerId)
    distAntes.current = 0
    if (ponteiros.current.size === 0) setGesto(false)
    const i = ini.current
    if (eraUm && i && t.z <= 1.02) {
      const dx = e.clientX - i.x, dy = e.clientY - i.y
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { ultimoToque.current = 0; aoDeslizar(dx < 0 ? 1 : -1) }
    }
    ini.current = null
  }
  return (
    <div data-zoom-foto className="relative flex size-full touch-none items-center justify-center overflow-hidden select-none"
      onPointerDown={descer} onPointerMove={mover} onPointerUp={subir} onPointerCancel={subir}
      onWheel={(e) => setT((a) => { const z = limitaZ(a.z - e.deltaY * 0.0025); return z === 1 ? { z, x: 0, y: 0 } : { ...a, z } })}>
      <img key={foto.id} src={foto.url} alt={alt} draggable={false} className="max-h-full max-w-full object-contain"
        style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.z})`, transition: gesto ? 'none' : 'transform 180ms ease-out', cursor: t.z > 1 ? 'grab' : 'zoom-in' }} />
    </div>
  )
}

/** Foto em tela cheia: deslize/setas/teclado para trocar, pinça para zoom, legenda editável e excluir. */
export function VisualizadorDeFotos({ fotos, indice, aoMudar, aoFechar }: { fotos: MemoryPhoto[]; indice: number | null; aoMudar: (i: number) => void; aoFechar: () => void }) {
  const aberto = indice != null
  const foto = indice != null ? fotos[indice] : undefined
  const total = fotos.length
  const ir = useCallback((d: number) => { if (indice != null && total > 1) aoMudar((indice + d + total) % total) }, [indice, total, aoMudar])

  useEffect(() => {
    if (!aberto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') ir(1); else if (e.key === 'ArrowLeft') ir(-1) }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [aberto, ir])
  // deixa a foto vizinha já carregada
  useEffect(() => { if (indice == null) return; for (const d of [1, -1]) { const v = fotos[(indice + d + total) % total]; if (v) new Image().src = v.url } }, [indice, fotos, total])

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent showCloseButton={false} className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-black p-0 text-white sm:max-w-none">
        <DialogTitle className="sr-only">Foto {indice != null ? indice + 1 : ''} de {total}</DialogTitle>
        <DialogDescription className="sr-only">Deslize para o lado ou use as setas para trocar de foto. Use a pinça ou dê dois toques para aproximar.</DialogDescription>
        {foto && (<>
          <div className="flex shrink-0 items-center justify-between px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
            <p className="text-sm tabular-nums text-white/80" aria-live="polite">{indice! + 1} / {total}</p>
            <IconButton label="Fechar" variant="ghost" className="size-11 text-white hover:bg-white/15 hover:text-white" onClick={aoFechar}><X className="size-6" aria-hidden /></IconButton>
          </div>
          <div className="relative min-h-0 flex-1">
            <ImagemComZoom foto={foto} alt={foto.caption || `Foto ${indice! + 1} de ${total}`} aoDeslizar={ir} />
            {total > 1 && (<>
              <IconButton label="Foto anterior" variant="ghost" className="absolute top-1/2 left-3 size-12 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white max-md:hidden" onClick={() => ir(-1)}><ChevronLeft className="size-7" aria-hidden /></IconButton>
              <IconButton label="Próxima foto" variant="ghost" className="absolute top-1/2 right-3 size-12 -translate-y-1/2 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white max-md:hidden" onClick={() => ir(1)}><ChevronRight className="size-7" aria-hidden /></IconButton>
            </>)}
          </div>
          <div className="flex shrink-0 items-center gap-2 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Input key={foto.id} defaultValue={foto.caption} placeholder="Escreva uma legenda" aria-label="Legenda da foto" maxLength={120}
              className="border-white/25 bg-white/10 text-white placeholder:text-white/50"
              onBlur={(e) => { if (e.target.value !== foto.caption) memoryPhotos.update(foto.id, { caption: e.target.value.trim() }) }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
            <ConfirmDelete titulo="Excluir esta foto?" descricao="Ela sai do livro. Isso não pode ser desfeito." aoConfirmar={() => { removerFotoDoLivro(foto); aoFechar(); toast.success('Foto excluída.') }}>
              <IconButton label="Excluir foto" variant="ghost" className="size-11 shrink-0 text-white hover:bg-white/15 hover:text-white"><Trash2 aria-hidden /></IconButton>
            </ConfirmDelete>
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Desktop: grade editorial. A primeira foto abre larga (16:9) e as outras seguem em colunas, cada uma na sua proporção natural.
 * Clique abre o visualizador em tela cheia (setas e teclado trocam de foto).
 */
export function GradeEditorial({ fotos, aoAbrir }: { fotos: MemoryPhoto[]; aoAbrir: (indice: number) => void }) {
  const [primeira, ...resto] = fotos
  const botao = 'group block w-full cursor-pointer overflow-hidden rounded-2xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
  return (
    <div className="grid gap-3">
      <button type="button" onClick={() => aoAbrir(0)} aria-label={`Abrir a foto 1 de ${fotos.length}${primeira.caption ? `: ${primeira.caption}` : ''}`} className={cn(botao, 'aspect-[16/9]')}>
        <img src={primeira.url} alt={primeira.caption || 'Foto 1'} loading="eager" decoding="async" draggable={false} className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.01] motion-reduce:transition-none" />
      </button>
      {resto.length > 0 && (
        <ul className="columns-2 gap-3 lg:columns-3">
          {resto.map((f, i) => (
            <li key={f.id} className="mb-3 break-inside-avoid">
              <button type="button" onClick={() => aoAbrir(i + 1)} aria-label={`Abrir a foto ${i + 2} de ${fotos.length}${f.caption ? `: ${f.caption}` : ''}`} className={botao}>
                <img src={miniaturaDe(f)} alt={f.caption || `Foto ${i + 2}`} loading="lazy" decoding="async" draggable={false} className="h-auto w-full transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
                  onError={(e) => { if (e.currentTarget.src !== f.url) e.currentTarget.src = f.url }} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
