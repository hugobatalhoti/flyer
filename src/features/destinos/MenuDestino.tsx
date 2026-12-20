import { ImageUp, Link2, MoreHorizontal, Pencil, RefreshCw, Trash2, ImageIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { rotuloLugar } from '@/lib/destinos'
import { IconButton } from '@/components/IconButton'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { buscarFotoDoDestino, enviarFotoDoDestino, removerFotoDoDestino, usarLinkComoFoto } from '@/lib/data/fotos'
import type { Destination } from '@/lib/types'
import { cn } from '@/lib/utils'
import { DestinoFormDialog } from './DestinoForm'

/** Menu ⋯ do destino: Editar e Trocar foto (enviar imagem, colar link, buscar de novo, remover). */
export function MenuDestino({ destino, className, aoExcluir }: { destino: Destination; className?: string; aoExcluir?: () => void }) {
  const arquivo = useRef<HTMLInputElement>(null)
  const [editar, setEditar] = useState(false)
  const [link, setLink] = useState(false)
  const [url, setUrl] = useState('')
  const item = 'min-h-11 md:min-h-0'

  async function enviar(f?: File) {
    if (!f) return
    try { await enviarFotoDoDestino(destino.id, f); toast.success('Foto atualizada.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui enviar a foto.') }
  }
  function colar() {
    try { usarLinkComoFoto(destino.id, url); setLink(false); setUrl(''); toast.success('Foto atualizada.') } catch (e) { toast.error(e instanceof Error ? e.message : 'Link inválido.') }
  }
  async function buscar() {
    toast.info('Buscando uma foto na Wikipédia…')
    await buscarFotoDoDestino(destino.id, true)
    toast[destinoTemFoto(destino.id) ? 'success' : 'warning'](destinoTemFoto(destino.id) ? 'Foto encontrada.' : 'Não achei uma foto para este lugar.')
  }

  return (
    <>
      <input ref={arquivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={`Escolher foto de ${destino.place}`} onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = '' }} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={`Opções de ${rotuloLugar(destino)}`} variant="secondary" className={cn('relative z-10', className)}><MoreHorizontal aria-hidden /></IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className={item} onSelect={() => setEditar(true)}><Pencil aria-hidden />Editar</DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className={item}><ImageIcon className="size-4" aria-hidden />Trocar foto</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem className={item} onSelect={() => arquivo.current?.click()}><ImageUp aria-hidden />Enviar imagem</DropdownMenuItem>
              <DropdownMenuItem className={item} onSelect={() => setLink(true)}><Link2 aria-hidden />Colar link</DropdownMenuItem>
              <DropdownMenuItem className={item} onSelect={() => void buscar()}><RefreshCw aria-hidden />Buscar automaticamente de novo</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className={cn(item, 'text-destructive focus:text-destructive')} disabled={!destino.cover_url} onSelect={() => { removerFotoDoDestino(destino.id); toast.success('Foto removida.') }}><Trash2 aria-hidden />Remover foto</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>
      <DestinoFormDialog aberto={editar} aoMudar={setEditar} destino={destino} aoExcluir={aoExcluir} />
      <ResponsiveDialog aberto={link} aoMudar={setLink} titulo="Colar link da foto" descricao={`Endereço de uma imagem para ${destino.place}.`}>
        <form className="grid gap-4 pt-1" onSubmit={(e) => { e.preventDefault(); colar() }}>
          <div className="grid gap-1.5"><Label htmlFor="link-foto">Link da imagem</Label><Input id="link-foto" inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus /></div>
          <RodapeForm><Button type="button" variant="outline" onClick={() => setLink(false)}>Cancelar</Button><Button type="submit" disabled={!url.trim()}>Usar esta foto</Button></RodapeForm>
        </form>
      </ResponsiveDialog>
    </>
  )
}

import { destinations } from '@/lib/data/store'
const destinoTemFoto = (id: string) => !!destinations.all().find((d) => d.id === id)?.cover_url
