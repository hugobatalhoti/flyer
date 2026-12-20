import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, type TouchEvent } from 'react'
import { toast } from 'sonner'
import { ConfirmDelete } from '@/components/ConfirmDelete'
import { IconButton } from '@/components/IconButton'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { miniaturaDe, removerFotoDoLivro } from '@/lib/data/recordacoes'
import { memoryPhotos } from '@/lib/data/store'
import type { MemoryPhoto } from '@/lib/types'

/** Grade responsiva das fotos do livro (2 colunas no celular, mais em telas maiores). Usa as miniaturas. */
export function GradeDeFotos({ fotos, aoAbrir }: { fotos: MemoryPhoto[]; aoAbrir: (indice: number) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
      {fotos.map((f, i) => (
        <li key={f.id}>
          <button type="button" onClick={() => aoAbrir(i)} aria-label={`Abrir a foto ${i + 1} de ${fotos.length}${f.caption ? `: ${f.caption}` : ''}`}
            className="group block aspect-square w-full cursor-pointer overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <img src={miniaturaDe(f)} alt={f.caption || `Foto ${i + 1}`} loading="lazy" decoding="async" className="size-full object-cover transition-opacity group-hover:opacity-90"
              onError={(e) => { if (e.currentTarget.src !== f.url) e.currentTarget.src = f.url }} />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Foto em tela cheia: deslize (celular) ou setas (desktop/teclado) para trocar; botão para fechar. */
export function VisualizadorDeFotos({ fotos, indice, aoMudar, aoFechar }: { fotos: MemoryPhoto[]; indice: number | null; aoMudar: (i: number) => void; aoFechar: () => void }) {
  const aberto = indice != null
  const foto = indice != null ? fotos[indice] : undefined
  const toque = useRef<{ x: number; y: number } | null>(null)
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

  const inicio = (e: TouchEvent) => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const fim = (e: TouchEvent) => {
    const t = toque.current; toque.current = null
    if (!t) return
    const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(dx < 0 ? 1 : -1)
  }

  return (
    <Dialog open={aberto} onOpenChange={(a) => !a && aoFechar()}>
      <DialogContent showCloseButton={false} className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-black p-0 text-white sm:max-w-none">
        <DialogTitle className="sr-only">Foto {indice != null ? indice + 1 : ''} de {total}</DialogTitle>
        <DialogDescription className="sr-only">Deslize para o lado ou use as setas para trocar de foto.</DialogDescription>
        {foto && (<>
          <div className="flex shrink-0 items-center justify-between px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
            <p className="text-sm tabular-nums text-white/80" aria-live="polite">{indice! + 1} / {total}</p>
            <IconButton label="Fechar" variant="ghost" className="size-11 text-white hover:bg-white/15 hover:text-white" onClick={aoFechar}><X className="size-6" aria-hidden /></IconButton>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center" onTouchStart={inicio} onTouchEnd={fim}>
            <img key={foto.id} src={foto.url} alt={foto.caption || `Foto ${indice! + 1} de ${total}`} className="max-h-full max-w-full object-contain select-none" draggable={false} />
            {total > 1 && (<>
              <IconButton label="Foto anterior" variant="ghost" className="absolute left-3 size-12 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white max-md:hidden" onClick={() => ir(-1)}><ChevronLeft className="size-7" aria-hidden /></IconButton>
              <IconButton label="Próxima foto" variant="ghost" className="absolute right-3 size-12 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white max-md:hidden" onClick={() => ir(1)}><ChevronRight className="size-7" aria-hidden /></IconButton>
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
