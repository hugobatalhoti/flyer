import { Minus, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ResponsiveDialog } from '@/components/ResponsiveDialog'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { abrirImagem, reduzir } from '@/lib/avatar'

const LADO = 288 // tamanho da área de enquadramento (px)
const SAIDA = 512 // lado do recorte final
const ZOOM_MAX = 4

/**
 * Enquadramento da foto de perfil: arraste para posicionar, pinça (celular), roda do mouse ou controle deslizante para o zoom,
 * dentro de uma máscara circular. Salva o recorte quadrado (a máscara redonda é só visual) e entrega também a original reduzida.
 */
export function EditorDeFoto({ origem, aoFechar, aoSalvar }: { origem: Blob | null; aoFechar: () => void; aoSalvar: (recorte: Blob, original: Blob) => Promise<void> }) {
  const [bmp, setBmp] = useState<ImageBitmap | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [z, setZ] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [salvando, setSalvando] = useState(false)
  const url = useMemo(() => (origem ? URL.createObjectURL(origem) : null), [origem])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  useEffect(() => {
    setBmp(null); setErro(null); setZ(1)
    if (!origem) return
    let vivo = true
    abrirImagem(origem).then((b) => { if (vivo) setBmp(b) }, (e: Error) => { if (vivo) setErro(e.message) })
    return () => { vivo = false }
  }, [origem])

  const base = bmp ? Math.max(LADO / bmp.width, LADO / bmp.height) : 1
  const escala = base * z
  const limita = (x: number, y: number, e = escala) => bmp ? { x: Math.min(0, Math.max(LADO - bmp.width * e, x)), y: Math.min(0, Math.max(LADO - bmp.height * e, y)) } : { x, y }
  // centraliza ao abrir
  useEffect(() => { if (bmp) setPos({ x: (LADO - bmp.width * base) / 2, y: (LADO - bmp.height * base) / 2 }) }, [bmp, base])

  function dar(zNovo: number) {
    if (!bmp) return
    const zz = Math.min(ZOOM_MAX, Math.max(1, zNovo)), e = base * zz
    // mantém o ponto do centro da área no mesmo lugar da foto
    const cx = (LADO / 2 - pos.x) / escala, cy = (LADO / 2 - pos.y) / escala
    setZ(zz); setPos(limita(LADO / 2 - cx * e, LADO / 2 - cy * e, e))
  }

  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const distAntes = useRef(0)
  const dist = () => { const [a, b] = [...ponteiros.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  function descer(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ponteiros.current.size === 2) distAntes.current = dist()
  }
  function mover(e: React.PointerEvent) {
    const p = ponteiros.current.get(e.pointerId)
    if (!p || !bmp) return
    if (ponteiros.current.size === 1) setPos((q) => limita(q.x + e.clientX - p.x, q.y + e.clientY - p.y))
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (ponteiros.current.size === 2) { const d = dist(); if (distAntes.current) dar(z * (d / distAntes.current)); distAntes.current = d }
  }
  const subir = (e: React.PointerEvent) => { ponteiros.current.delete(e.pointerId); distAntes.current = 0 }

  async function salvar() {
    if (!bmp || !origem) return
    setSalvando(true)
    try {
      const c = document.createElement('canvas'); c.width = c.height = SAIDA
      const ctx = c.getContext('2d')!
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bmp, -pos.x / escala, -pos.y / escala, LADO / escala, LADO / escala, 0, 0, SAIDA, SAIDA)
      const recorte = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Não consegui gerar o recorte.'))), 'image/jpeg', 0.9))
      await aoSalvar(recorte, await reduzir(origem, 1280))
      aoFechar()
    } finally { setSalvando(false) }
  }

  return (
    <ResponsiveDialog aberto={!!origem} aoMudar={(a) => !a && aoFechar()} titulo="Ajustar foto" descricao="Arraste para enquadrar e use a pinça ou o controle para aproximar.">
      <div className="grid justify-items-center gap-5 pt-2 pb-2">
        {erro ? <p role="alert" className="text-sm text-destructive">{erro}</p> : (
          <div data-vaul-no-drag data-zoom-foto onPointerDown={descer} onPointerMove={mover} onPointerUp={subir} onPointerCancel={subir}
            onWheel={(e) => dar(z - e.deltaY * 0.002)}
            className="relative cursor-grab touch-none overflow-hidden rounded-xl bg-muted select-none active:cursor-grabbing" style={{ width: LADO, height: LADO }}>
            {url && bmp && <img src={url} alt="" draggable={false} className="pointer-events-none absolute max-w-none" style={{ width: bmp.width * escala, height: bmp.height * escala, left: pos.x, top: pos.y }} />}
            {/* máscara circular: escurece fora do círculo */}
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgb(0_0_0/0.55)] ring-2 ring-white/80" />
          </div>
        )}
        <div className="flex w-full max-w-72 items-center gap-3">
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Diminuir o zoom" onClick={() => dar(z - 0.25)}><Minus aria-hidden /></Button>
          <Slider min={1} max={ZOOM_MAX} step={0.01} value={[z]} onValueChange={([v]) => dar(v)} aria-label="Zoom" disabled={!bmp} />
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Aumentar o zoom" onClick={() => dar(z + 0.25)}><Plus aria-hidden /></Button>
        </div>
        <div className="flex w-full gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <Button variant="outline" className="h-11 flex-1" onClick={aoFechar}>Cancelar</Button>
          <Button className="h-11 flex-1" disabled={!bmp || salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Salvar foto'}</Button>
        </div>
      </div>
    </ResponsiveDialog>
  )
}
