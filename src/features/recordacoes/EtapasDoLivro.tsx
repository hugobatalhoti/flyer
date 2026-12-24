import { ArrowDown, ArrowUp, BookText, CalendarDays, Check, ChevronRight, Image, ImagePlus, MoreHorizontal, Palette, Trash2, Upload, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { IconButton } from '@/components/IconButton'
import { ResponsiveDialog, RodapeForm } from '@/components/ResponsiveDialog'
import { Segmentado } from '@/components/Segmentado'
import { TelaCheia } from '@/components/TelaCheia'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useDesktop } from '@/hooks/use-media-query'
import { avisoDeFotos, avisoDeHistoria } from '@/lib/avisos'
import { adicionarFotos, enviarCapa, fotosDoLivro, miniaturaDe, moverFoto, removerCapaEnviada, removerFotoDoLivro } from '@/lib/data/recordacoes'
import { memories, memoryPhotos, notificarParceiro, removerRecordacao, trips } from '@/lib/data/store'
import { formatarData } from '@/lib/finance'
import type { CapaFonte, Memory, SpineColor } from '@/lib/types'
import { cn } from '@/lib/utils'
import { CapaDoLivro } from './CapaDoLivro'
import { cores, couro, fontesDeCapa, listaCores, listaFontes } from './cores'
import { SEM_VIAGEM } from './LivroForm'

/** Envia fotos para o livro, com avisos na tela e aviso para o parceiro. */
export async function enviarFotosDoLivro(livro: Memory, arquivos: File[]) {
  if (arquivos.length === 0) return
  const aviso = toast.loading(`Colocando ${arquivos.length === 1 ? 'a foto' : `${arquivos.length} fotos`} no livro…`)
  const r = await adicionarFotos(livro.id, arquivos)
  if (r.ok && !r.falhas) toast.success(r.ok === 1 ? 'Foto adicionada ao livro.' : `${r.ok} fotos adicionadas ao livro.`, { id: aviso })
  else if (r.ok) toast.warning(`${r.ok} ${r.ok === 1 ? 'foto entrou' : 'fotos entraram'}; ${r.falhas} não ${r.falhas === 1 ? 'deu' : 'deram'} certo.`, { id: aviso })
  else toast.error('Não consegui adicionar as fotos. Escolha arquivos de imagem.', { id: aviso })
  if (r.ok) notificarParceiro('recordacao', (quem) => avisoDeFotos(quem, r.ok, livro.title), `/recordacoes/${livro.id}`)
}

type Etapa = 'titulo' | 'historia' | 'capa' | 'fotos' | 'excluir' | null
type Props = { livro: Memory; aoExcluido: () => void }

const itens: { etapa: Exclude<Etapa, null>; rotulo: string; detalhe: string; icone: LucideIcon }[] = [
  { etapa: 'titulo', rotulo: 'Título e data', detalhe: 'Nome, subtítulo, viagem e data', icone: CalendarDays },
  { etapa: 'historia', rotulo: 'História', detalhe: 'Escrever ou editar o texto do livro', icone: BookText },
  { etapa: 'capa', rotulo: 'Cores e capa', detalhe: 'Cor, foto da capa e fonte do título', icone: Palette },
  { etapa: 'fotos', rotulo: 'Fotos', detalhe: 'Adicionar, remover e reordenar', icone: Image },
]

/** Menu ⋯ do livro: cada opção abre uma etapa separada e simples. Menu no desktop, folha de baixo no celular. */
export function MenuDoLivro({ livro, aoExcluido }: Props) {
  const desktop = useDesktop()
  const [menu, setMenu] = useState(false)
  const [etapa, setEtapa] = useState<Etapa>(null)
  const abrir = (e: Exclude<Etapa, null>) => { setMenu(false); window.setTimeout(() => setEtapa(e), desktop ? 0 : 220) }
  const fechar = (a: boolean) => { if (!a) setEtapa(null) }
  return (
    <>
      {desktop ? (
        <DropdownMenu open={menu} onOpenChange={setMenu}>
          <DropdownMenuTrigger asChild><IconButton label="Opções do livro" variant="outline"><MoreHorizontal aria-hidden /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {itens.map((i) => <DropdownMenuItem key={i.etapa} onSelect={() => abrir(i.etapa)}>{i.rotulo}</DropdownMenuItem>)}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => abrir('excluir')}>Excluir livro</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <>
          <IconButton label="Opções do livro" variant="outline" className="size-11" onClick={() => setMenu(true)}><MoreHorizontal aria-hidden /></IconButton>
          <Drawer open={menu} onOpenChange={setMenu}>
            <DrawerContent>
              <DrawerHeader className="text-left"><DrawerTitle>{livro.title}</DrawerTitle><DrawerDescription>O que você quer mudar neste livro?</DrawerDescription></DrawerHeader>
              <div className="overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]" data-vaul-no-drag>
                <ul className="divide-y border-y">
                  {itens.map((i) => (
                    <li key={i.etapa}>
                      <button type="button" onClick={() => abrir(i.etapa)} className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left outline-none transition-colors active:bg-accent focus-visible:bg-accent">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted"><i.icone className="size-5" aria-hidden /></span>
                        <span className="min-w-0 flex-1"><span className="block font-medium">{i.rotulo}</span><span className="block text-sm text-muted-foreground">{i.detalhe}</span></span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 border-y">
                  <button type="button" onClick={() => abrir('excluir')} className="flex min-h-14 w-full items-center gap-4 px-4 text-left font-medium text-destructive outline-none transition-colors active:bg-accent focus-visible:bg-accent">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-destructive-soft"><Trash2 className="size-5" aria-hidden /></span>Excluir livro
                  </button>
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </>
      )}
      {etapa === 'titulo' && <TituloEData livro={livro} aoFechar={() => fechar(false)} />}
      {etapa === 'historia' && <Historia livro={livro} aoFechar={() => fechar(false)} />}
      {etapa === 'capa' && <CoresECapa livro={livro} aoFechar={() => fechar(false)} />}
      {etapa === 'fotos' && <GerenciarFotos livro={livro} aoFechar={() => fechar(false)} />}
      <AlertDialog open={etapa === 'excluir'} onOpenChange={fechar}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir “{livro.title}”?</AlertDialogTitle><AlertDialogDescription>O livro e todas as fotos dele saem da estante. Isso não pode ser desfeito.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive-hover" onClick={() => { removerRecordacao(livro.id); toast.success('Livro excluído.'); aoExcluido() }}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

/* ---------- Título e data ---------- */
function TituloEData({ livro, aoFechar }: { livro: Memory; aoFechar: () => void }) {
  const viagens = trips.useRows().slice().sort((a, b) => b.start_date.localeCompare(a.start_date))
  const [titulo, setTitulo] = useState(livro.title)
  const [subtitulo, setSubtitulo] = useState(livro.subtitle)
  const [data, setData] = useState(livro.happened_on ?? '')
  const [viagem, setViagem] = useState(livro.trip_id ?? SEM_VIAGEM)
  const [erro, setErro] = useState('')
  function escolher(v: string) { setViagem(v); const t = trips.all().find((x) => x.id === v); if (t && !data) setData(t.start_date) }
  function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!titulo.trim()) { setErro('Dê um título ao livro.'); return }
    const t = trips.all().find((x) => x.id === viagem)
    memories.update(livro.id, { title: titulo.trim(), subtitle: subtitulo.trim(), happened_on: data || t?.start_date || null, trip_id: t?.id ?? null, destination_id: t?.destination_id ?? livro.destination_id })
    toast.success('Livro atualizado.')
    aoFechar()
  }
  return (
    <ResponsiveDialog aberto aoMudar={(a) => !a && aoFechar()} titulo="Título e data" descricao="Os campos já vêm com os dados atuais do livro.">
      <form onSubmit={salvar} className="grid gap-4 pb-2">
        <div className="grid gap-2"><Label htmlFor="e-titulo">Título</Label><Input id="e-titulo" value={titulo} maxLength={60} onChange={(e) => { setTitulo(e.target.value); setErro('') }} aria-invalid={!!erro} />{erro && <p className="text-sm text-destructive" role="alert">{erro}</p>}</div>
        <div className="grid gap-2"><Label htmlFor="e-sub">Subtítulo</Label><Input id="e-sub" value={subtitulo} maxLength={80} onChange={(e) => setSubtitulo(e.target.value)} /></div>
        <div className="grid gap-2"><Label htmlFor="e-data">Data</Label><Input id="e-data" type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
        <div className="grid gap-2">
          <Label htmlFor="e-viagem">Viagem ligada</Label>
          <Select value={viagem} onValueChange={escolher}>
            <SelectTrigger id="e-viagem" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={SEM_VIAGEM}>Sem viagem ligada</SelectItem>{viagens.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} · {formatarData(t.start_date)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <RodapeForm><Button type="button" variant="outline" className="h-11" onClick={aoFechar}>Cancelar</Button><Button type="submit" className="h-11">Salvar</Button></RodapeForm>
      </form>
    </ResponsiveDialog>
  )
}

/* ---------- História: editor confortável com rascunho automático ---------- */
const chaveRascunho = (id: string) => `flyer:rascunho-historia:${id}`
function Historia({ livro, aoFechar }: { livro: Memory; aoFechar: () => void }) {
  const desktop = useDesktop()
  const rascunho = localStorage.getItem(chaveRascunho(livro.id))
  const [texto, setTexto] = useState(rascunho ?? livro.story)
  const [recuperado] = useState(rascunho != null && rascunho !== livro.story)
  const [salvoEm, setSalvoEm] = useState<string | null>(null)
  // rascunho: guarda a cada pausa na digitação
  useEffect(() => {
    if (texto === livro.story) { localStorage.removeItem(chaveRascunho(livro.id)); return }
    const t = setTimeout(() => { localStorage.setItem(chaveRascunho(livro.id), texto); setSalvoEm(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })) }, 700)
    return () => clearTimeout(t)
  }, [texto, livro.id, livro.story])
  const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0
  function salvar() {
    memories.update(livro.id, { story: texto.trim() })
    localStorage.removeItem(chaveRascunho(livro.id))
    notificarParceiro('recordacao', (quem) => avisoDeHistoria(quem, livro.title), `/recordacoes/${livro.id}`)
    toast.success('História salva.')
    aoFechar()
  }
  const area = (
    <Textarea autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="História do livro" placeholder="Como foi, o que mais marcou, o que vocês comeram, o que não esquecer…"
      className={cn('selecionavel min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-5 py-4 font-serif text-lg leading-8 shadow-none focus-visible:ring-0', desktop && 'min-h-[55dvh]')} />
  )
  const rodape = (
    <p className="flex items-center justify-between gap-3 px-5 py-2 text-xs text-muted-foreground" role="status">
      <span>{recuperado && !salvoEm ? 'Rascunho recuperado' : salvoEm ? `Rascunho salvo às ${salvoEm}` : 'O texto é guardado como rascunho enquanto você escreve'}</span>
      <span className="tabular-nums">{palavras} {palavras === 1 ? 'palavra' : 'palavras'}</span>
    </p>
  )
  if (!desktop) {
    return (
      <TelaCheia aberto aoFechar={aoFechar} titulo="História" acoes={<Button className="mr-1 h-11" onClick={salvar}>Salvar</Button>}>
        <div className="flex h-full flex-col">{area}{rodape}</div>
      </TelaCheia>
    )
  }
  return (
    <ResponsiveDialog aberto aoMudar={(a) => !a && aoFechar()} titulo="História" descricao="Escreva com calma. O rascunho é guardado sozinho." largo>
      <div className="-mx-6 flex flex-col border-y">{area}{rodape}</div>
      <RodapeForm><Button variant="outline" onClick={aoFechar}>Fechar</Button><Button onClick={salvar}>Salvar história</Button></RodapeForm>
    </ResponsiveDialog>
  )
}

/* ---------- Cores e capa (com prévia ao vivo) ---------- */
function CoresECapa({ livro, aoFechar }: { livro: Memory; aoFechar: () => void }) {
  const fotos = fotosDoLivro(memoryPhotos.useRows(), livro.id)
  const [cor, setCor] = useState<SpineColor>(livro.color)
  const [fonte, setFonte] = useState<CapaFonte>(livro.cover_font ?? 'padrao')
  const [foto, setFoto] = useState<string | null>(livro.cover_url ?? null)
  const [caminho, setCaminho] = useState<string | null>(livro.cover_path ?? null)
  const [modo, setModo] = useState<'nenhuma' | 'livro' | 'aparelho'>(livro.cover_url ? (livro.cover_path ? 'aparelho' : 'livro') : 'nenhuma')
  const [enviando, setEnviando] = useState(false)
  const novosEnvios = useRef<string[]>([])
  const arquivo = useRef<HTMLInputElement>(null)

  async function enviar(f?: File) {
    if (!f) return
    setEnviando(true)
    try { const r = await enviarCapa(livro.id, f); if (r.path) novosEnvios.current.push(r.path); setFoto(r.url); setCaminho(r.path) } catch (e) { toast.error(e instanceof Error ? e.message : 'Não consegui enviar a imagem.') } finally { setEnviando(false) }
  }
  function trocarModo(m: typeof modo) {
    setModo(m)
    if (m === 'nenhuma') { setFoto(null); setCaminho(null) }
  }
  function salvar() {
    memories.update(livro.id, { color: cor, cover_font: fonte, cover_url: foto, cover_path: caminho })
    // limpa arquivos de capa que não valem mais (a anterior e envios descartados)
    if (livro.cover_path && livro.cover_path !== caminho) removerCapaEnviada(livro.cover_path)
    for (const p of novosEnvios.current) if (p !== caminho) removerCapaEnviada(p)
    toast.success('Capa atualizada.')
    aoFechar()
  }
  function cancelar() { for (const p of novosEnvios.current) removerCapaEnviada(p); aoFechar() }
  return (
    <ResponsiveDialog aberto aoMudar={(a) => !a && cancelar()} titulo="Cores e capa" descricao="A prévia muda enquanto você escolhe.">
      <div className="grid gap-5 pb-2">
        <div className="mx-auto w-36"><CapaDoLivro titulo={livro.title} subtitulo={livro.subtitle} cor={cor} fonte={fonte} foto={foto} /></div>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Cor da capa</legend>
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Cor da capa">
            {listaCores.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cor === c} aria-label={cores[c].rotulo} onClick={() => setCor(c)}
                className={cn('grid size-11 cursor-pointer place-items-center rounded-full border border-foreground/20 outline-none focus-visible:ring-2 focus-visible:ring-ring', cor === c && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')} style={{ background: couro(c) }}>
                {cor === c && <Check className="size-5" style={{ color: cores[c].base === '#fafafa' || cores[c].base === '#d4d4d8' || cores[c].base === '#85ced1' || cores[c].base === '#9caf88' ? '#18181b' : '#fafafa' }} aria-hidden />}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Fonte do título</legend>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Fonte do título">
            {listaFontes.map((f) => (
              <button key={f} type="button" role="radio" aria-checked={fonte === f} onClick={() => setFonte(f)}
                className={cn('flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-xl ring-1 ring-border px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', fonte === f ? 'border-foreground bg-accent' : 'hover:bg-accent/50')}>
                <span className="w-full truncate text-xl leading-7" style={{ fontFamily: fontesDeCapa[f].familia, fontWeight: 600 }}>{livro.title}</span>
                <span className="text-xs text-muted-foreground">{fontesDeCapa[f].rotulo}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Foto da capa (opcional)</legend>
          <Segmentado rotulo="Origem da foto da capa" valor={modo} aoMudar={trocarModo} opcoes={[{ valor: 'nenhuma', rotulo: 'Sem foto' }, { valor: 'livro', rotulo: 'Do livro' }, { valor: 'aparelho', rotulo: 'Do aparelho' }]} />
          {modo === 'livro' && (fotos.length === 0
            ? <p className="text-sm text-muted-foreground">Este livro ainda não tem fotos. Adicione fotos primeiro ou envie uma do aparelho.</p>
            : <ul className="grid grid-cols-4 gap-2">{fotos.map((f) => (
              <li key={f.id}><button type="button" aria-label="Usar esta foto na capa" aria-pressed={foto === f.url} onClick={() => { setFoto(f.url); setCaminho(null) }} className={cn('relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring', foto === f.url && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')}><img src={miniaturaDe(f)} alt="" loading="lazy" className="size-full object-cover" onError={(e) => { if (e.currentTarget.src !== f.url) e.currentTarget.src = f.url }} /></button></li>
            ))}</ul>)}
          {modo === 'aparelho' && (
            <div className="grid gap-2">
              <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = '' }} />
              <Button type="button" variant="outline" className="h-11" disabled={enviando} onClick={() => arquivo.current?.click()}><Upload aria-hidden />{enviando ? 'Enviando…' : foto ? 'Trocar imagem' : 'Escolher imagem'}</Button>
            </div>
          )}
        </fieldset>
        <RodapeForm><Button type="button" variant="outline" className="h-11" onClick={cancelar}>Cancelar</Button><Button className="h-11" onClick={salvar}>Salvar capa</Button></RodapeForm>
      </div>
    </ResponsiveDialog>
  )
}

/* ---------- Fotos: adicionar, remover e reordenar ---------- */
function GerenciarFotos({ livro, aoFechar }: { livro: Memory; aoFechar: () => void }) {
  const todas = memoryPhotos.useRows()
  const entrada = useRef<HTMLInputElement>(null)
  const fotos = fotosDoLivro(todas, livro.id)
  return (
    <ResponsiveDialog aberto aoMudar={(a) => !a && aoFechar()} titulo="Fotos do livro" descricao="Use as setas para mudar a ordem. A primeira aparece primeiro no livro.">
      <div className="grid gap-3 pb-2">
        <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(ev) => { void enviarFotosDoLivro(livro, [...(ev.target.files ?? [])]); ev.target.value = '' }} />
        <Button className="h-11" onClick={() => entrada.current?.click()}><ImagePlus aria-hidden />Adicionar fotos</Button>
        {fotos.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Nenhuma foto ainda.</p> : (
          <ul className="grid gap-2">
            {fotos.map((f, i) => (
              <li key={f.id} className="flex items-center gap-2 rounded-xl ring-1 ring-border p-2">
                <img src={miniaturaDe(f)} alt="" loading="lazy" className="size-14 shrink-0 rounded-lg object-cover" onError={(e) => { if (e.currentTarget.src !== f.url) e.currentTarget.src = f.url }} />
                <span className="min-w-0 flex-1 truncate text-sm">{f.caption || `Foto ${i + 1}`}</span>
                <IconButton label="Mover para cima" className="size-11" disabled={i === 0} onClick={() => moverFoto(todas, livro.id, f.id, -1)}><ArrowUp aria-hidden /></IconButton>
                <IconButton label="Mover para baixo" className="size-11" disabled={i === fotos.length - 1} onClick={() => moverFoto(todas, livro.id, f.id, 1)}><ArrowDown aria-hidden /></IconButton>
                <IconButton label="Excluir foto" className="size-11 text-destructive" onClick={() => { removerFotoDoLivro(f); toast.success('Foto excluída.') }}><Trash2 aria-hidden /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ResponsiveDialog>
  )
}
