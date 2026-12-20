import { ArrowLeft, CalendarDays, ImagePlus, MapPin, Pencil, Wallet } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { AnimatedText } from '@/components/AnimatedText'
import { Flag, nomePais } from '@/components/Flag'
import { IconButton } from '@/components/IconButton'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { adicionarFotos, fotosDoLivro } from '@/lib/data/recordacoes'
import { rotuloDaViagem } from '@/lib/destinos'
import { destinations, expenses, memories, memoryPhotos, trips } from '@/lib/data/store'
import { formatarData, totalGasto } from '@/lib/finance'
import { countTripDays } from '@/lib/datas'
import { labels } from '@/lib/types'
import { GradeDeFotos, VisualizadorDeFotos } from './Album'
import { couro } from './cores'
import { LivroFormDialog } from './LivroForm'

export function LivroPage() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const livro = memories.useRows().find((m) => m.id === id)
  const todasFotos = memoryPhotos.useRows()
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const fotos = useMemo(() => fotosDoLivro(todasFotos, id), [todasFotos, id])
  const [editando, setEditando] = useState(false)
  const [aberta, setAberta] = useState<number | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  async function enviar(arquivos: File[]) {
    if (!livro || arquivos.length === 0) return
    setEnviando(true)
    const aviso = toast.loading(`Colocando ${arquivos.length === 1 ? 'a foto' : `${arquivos.length} fotos`} no livro…`)
    const r = await adicionarFotos(livro.id, arquivos)
    setEnviando(false)
    if (r.ok && !r.falhas) toast.success(r.ok === 1 ? 'Foto adicionada ao livro.' : `${r.ok} fotos adicionadas ao livro.`, { id: aviso })
    else if (r.ok) toast.warning(`${r.ok} ${r.ok === 1 ? 'foto entrou' : 'fotos entraram'}; ${r.falhas} não ${r.falhas === 1 ? 'deu' : 'deram'} certo.`, { id: aviso })
    else toast.error('Não consegui adicionar as fotos. Escolha arquivos de imagem.', { id: aviso })
  }

  if (!livro) return <Carregavel><EmptyState icone={ImagePlus} titulo="Livro não encontrado" texto="Ele pode ter sido excluído." acao={<Button variant="outline" asChild><Link to="/recordacoes">Voltar à estante</Link></Button>} /></Carregavel>

  const viagem = viagens.find((t) => t.id === livro.trip_id)
  const gastosDaViagem = viagem ? gastos.filter((g) => g.trip_id === viagem.id) : []
  const total = totalGasto(gastosDaViagem)
  const dias = viagem ? countTripDays(viagem.start_date, viagem.end_date).dias : 0
  const passeios = [...new Set(gastosDaViagem.filter((g) => g.category === 'passeios' && g.description).map((g) => g.description))]

  return (
    <Carregavel>
      <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2"><Link to="/recordacoes"><ArrowLeft aria-hidden />Estante</Link></Button>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-end gap-4">
          <span aria-hidden className="mb-1 hidden h-16 w-3 shrink-0 rounded-[2px] shadow-md sm:block" style={{ background: couro(livro.color) }} />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight"><AnimatedText texto={livro.title} /></h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
              {viagem && <span className="flex items-center gap-1.5"><Flag code={viagem.country_code} />{rotuloDaViagem(viagem, destinations.all())}, {nomePais(viagem.country_code)}</span>}
              {livro.subtitle && <span>{livro.subtitle}</span>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => entrada.current?.click()} disabled={enviando}><ImagePlus aria-hidden />Adicionar fotos</Button>
          <IconButton label="Editar livro" variant="outline" onClick={() => setEditando(true)}><Pencil aria-hidden /></IconButton>
          <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => { void enviar([...(e.target.files ?? [])]); e.target.value = '' }} />
        </div>
      </div>

      <div className="relative"
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setArrastando(true) } }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastando(false); void enviar([...e.dataTransfer.files]) }}>
        {fotos.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">Este livro ainda não tem fotos</p>
            <Button variant="outline" onClick={() => entrada.current?.click()} disabled={enviando}><ImagePlus aria-hidden />Adicionar fotos</Button>
          </div>
        ) : <GradeDeFotos fotos={fotos} aoAbrir={setAberta} />}
        {arrastando && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-xl border-2 border-dashed border-foreground/60 bg-background/80 text-lg font-medium">Solte as fotos para colocar no livro</div>}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Card className="entrada" style={{ '--i': 1 } as React.CSSProperties}>
          <CardContent className="grid gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">A história</h2>
            {livro.story
              ? <p className="font-serif text-lg leading-relaxed whitespace-pre-line">{livro.story}</p>
              : <p className="text-sm text-muted-foreground">Ainda não contaram esta história. <button type="button" className="cursor-pointer font-medium text-foreground underline underline-offset-4" onClick={() => setEditando(true)}>Escrever agora</button></p>}
            {passeios.length > 0 && (
              <div className="grid gap-1.5 border-t pt-3">
                <h3 className="text-sm font-medium text-muted-foreground">O que fizeram</h3>
                <ul className="flex flex-wrap gap-2">{passeios.map((p) => <li key={p} className="rounded-full border px-3 py-1 text-sm">{p}</li>)}</ul>
              </div>
            )}
          </CardContent>
        </Card>
        {viagem && (
          <Card className="entrada" style={{ '--i': 2 } as React.CSSProperties}>
            <CardContent className="grid gap-4">
              <h2 className="text-sm font-medium text-muted-foreground">A viagem</h2>
              <dl className="grid gap-3 text-sm">
                <div className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 text-muted-foreground" aria-hidden /><div><dt className="text-muted-foreground">Quando</dt><dd className="font-medium">{formatarData(viagem.start_date)} a {formatarData(viagem.end_date)} · <AnimatedNumber valor={dias} formato="inteiro" /> {dias === 1 ? 'dia' : 'dias'}</dd></div></div>
                <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 text-muted-foreground" aria-hidden /><div><dt className="text-muted-foreground">Situação</dt><dd className="font-medium">{labels.tripStatus[viagem.status]}</dd></div></div>
                {gastosDaViagem.length > 0 && <div className="flex items-start gap-2"><Wallet className="mt-0.5 size-4 text-muted-foreground" aria-hidden /><div><dt className="text-muted-foreground">Gastaram, os dois juntos</dt><dd className="text-xl font-semibold"><AnimatedNumber valor={total} /></dd></div></div>}
              </dl>
              <Button variant="outline" asChild><Link to={`/viagens/${viagem.id}`}>Ver a viagem</Link></Button>
            </CardContent>
          </Card>
        )}
      </div>

      <LivroFormDialog aberto={editando} aoMudar={setEditando} livro={livro} aoExcluir={() => navegar('/recordacoes')} />
      <VisualizadorDeFotos fotos={fotos} indice={aberta} aoMudar={setAberta} aoFechar={() => setAberta(null)} />
    </Carregavel>
  )
}
