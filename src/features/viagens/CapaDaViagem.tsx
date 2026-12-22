import { ImageUp, Link2, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DestinoCapa } from '@/features/destinos/DestinoCapa'
import { buscarFotoDoDestino, enviarFotoDoDestino, removerFotoDoDestino, usarLinkComoFoto } from '@/lib/data/fotos'
import { destinations, garantirVinculos, trips } from '@/lib/data/store'
import type { Trip } from '@/lib/types'

/**
 * Foto de capa da viagem, dentro de "Editar viagem" (vale também para viagens concluídas).
 * A capa é a do destino ligado à viagem; se ainda não houver destino, ele é ligado/criado na hora.
 */
export function CapaDaViagem({ trip }: { trip: Trip }) {
  const viagem = trips.useRows().find((t) => t.id === trip.id) ?? trip
  const destino = destinations.useRows().find((d) => d.id === viagem.destination_id)
  const arquivo = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)
  const [link, setLink] = useState<string | null>(null)

  function destinoId() {
    if (!trips.all().find((t) => t.id === trip.id)?.destination_id) garantirVinculos()
    return trips.all().find((t) => t.id === trip.id)?.destination_id ?? null
  }
  async function executar(fn: (id: string) => Promise<void> | void, ok: string) {
    const id = destinoId()
    if (!id) return void toast.error('Não consegui ligar esta viagem a um destino. Confira o lugar e o país.')
    setOcupado(true)
    try { await fn(id); toast.success(ok) } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui trocar a foto.') } finally { setOcupado(false) }
  }

  return (
    <div className="grid gap-2">
      <span className="text-sm leading-none font-medium">Foto de capa</span>
      <div className="grid gap-3 sm:flex sm:items-center">
        <DestinoCapa destino={destino} tamanho="mini" zoom={false} className="h-32 w-full shrink-0 rounded-md sm:h-16 sm:w-24" alt="" />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={ocupado} onClick={() => arquivo.current?.click()}>{ocupado ? <Loader2 className="animate-spin" aria-hidden /> : <ImageUp aria-hidden />}Enviar imagem</Button>
          <Button type="button" variant="outline" size="sm" disabled={ocupado} onClick={() => setLink(link === null ? '' : null)}><Link2 aria-hidden />Colar link</Button>
          <Button type="button" variant="outline" size="sm" disabled={ocupado} onClick={() => void executar((id) => buscarFotoDoDestino(id, true), 'Busca concluída.')}><RefreshCw aria-hidden />Buscar sozinho</Button>
          {destino?.cover_url && <Button type="button" variant="ghost" size="sm" disabled={ocupado} onClick={() => void executar((id) => removerFotoDoDestino(id), 'Foto removida.')}><Trash2 aria-hidden />Remover</Button>}
        </div>
      </div>
      <input ref={arquivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Escolher foto de capa" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void executar((id) => enviarFotoDoDestino(id, f), 'Foto atualizada.') }} />
      {link !== null && (
        <div className="flex gap-2">
          <Input inputMode="url" placeholder="https://" aria-label="Link da imagem" value={link} onChange={(e) => setLink(e.target.value)} />
          <Button type="button" disabled={!link.trim() || ocupado} onClick={() => void executar((id) => usarLinkComoFoto(id, link), 'Foto atualizada.').then(() => setLink(null))}>Usar</Button>
        </div>
      )}
    </div>
  )
}
