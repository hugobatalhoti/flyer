import { CalendarDays, ImagePlus, MapPin, Wallet } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag, nomePais } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { fotosDoLivro, miniaturaDe } from '@/lib/data/recordacoes'
import { rotuloDaViagem } from '@/lib/destinos'
import { destinations, expenses, memories, memoryPhotos, trips } from '@/lib/data/store'
import { formatarData, totalGasto } from '@/lib/finance'
import { countTripDays } from '@/lib/datas'
import { labels } from '@/lib/types'
import { CarrosselDeFotos, VisualizadorDeFotos } from './Album'
import { CapaDoLivro } from './CapaDoLivro'
import { MenuDoLivro, enviarFotosDoLivro } from './EtapasDoLivro'
import { anoDe, fontesDeCapa } from './cores'

export function LivroPage() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const livro = memories.useRows().find((m) => m.id === id)
  const todasFotos = memoryPhotos.useRows()
  const viagens = trips.useRows()
  const gastos = expenses.useRows()
  const fotos = useMemo(() => fotosDoLivro(todasFotos, id), [todasFotos, id])
  const [aberta, setAberta] = useState<number | null>(null)
  const [arrastando, setArrastando] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)

  if (!livro) return <Carregavel><EmptyState icone={ImagePlus} titulo="Livro não encontrado" texto="Ele pode ter sido excluído." acao={<Button variant="outline" asChild><Link to="/recordacoes">Voltar à estante</Link></Button>} /></Carregavel>

  const viagem = viagens.find((t) => t.id === livro.trip_id)
  const gastosDaViagem = viagem ? gastos.filter((g) => g.trip_id === viagem.id) : []
  const total = totalGasto(gastosDaViagem)
  const dias = viagem ? countTripDays(viagem.start_date, viagem.end_date).dias : 0
  const passeios = [...new Set(gastosDaViagem.filter((g) => g.category === 'passeios' && g.description).map((g) => g.description))]
  const daCapa = livro.cover_url ? fotos.find((f) => f.url === livro.cover_url) : undefined
  const fonte = fontesDeCapa[livro.cover_font] ?? fontesDeCapa.padrao
  const paragrafos = livro.story.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)

  return (
    <Carregavel>
      <PageHeader titulo={livro.title} />
      <div className="mb-5 flex items-start gap-4">
        <div className="w-24 shrink-0 md:w-32"><CapaDoLivro titulo={livro.title} subtitulo={livro.subtitle} cor={livro.color} fonte={livro.cover_font} foto={livro.cover_url} miniatura={daCapa ? miniaturaDe(daCapa) : null} /></div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight max-md:hidden" style={{ fontFamily: fonte.familia }}>{livro.title}</h1>
          <p className="mt-1 grid gap-1 text-sm text-muted-foreground md:text-base">
            {livro.subtitle && <span>{livro.subtitle}</span>}
            {viagem && <span className="flex items-center gap-1.5"><Flag code={viagem.country_code} />{rotuloDaViagem(viagem, destinations.all())}, {nomePais(viagem.country_code)}</span>}
            <span>{anoDe(livro) || 'Sem data'} · {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</span>
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Button className="h-11" onClick={() => entrada.current?.click()}><ImagePlus aria-hidden />Adicionar fotos</Button>
            <MenuDoLivro livro={livro} aoExcluido={() => navegar('/recordacoes')} />
            <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => { void enviarFotosDoLivro(livro, [...(e.target.files ?? [])]); e.target.value = '' }} />
          </div>
        </div>
      </div>

      <div className="relative"
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setArrastando(true) } }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastando(false); void enviarFotosDoLivro(livro, [...e.dataTransfer.files]) }}>
        {fotos.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
            <p className="text-sm text-muted-foreground">Este livro ainda não tem fotos</p>
            <Button variant="outline" className="h-11" onClick={() => entrada.current?.click()}><ImagePlus aria-hidden />Adicionar fotos</Button>
          </div>
        ) : <CarrosselDeFotos fotos={fotos} aoAbrir={setAberta} />}
        {arrastando && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl border-2 border-dashed border-foreground/60 bg-background/80 text-lg font-medium">Solte as fotos para colocar no livro</div>}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Card className="entrada" style={{ '--i': 1 } as React.CSSProperties}>
          <CardContent className="grid gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">A história</h2>
            {paragrafos.length > 0
              ? <div className="selecionavel grid gap-4 font-serif text-lg leading-8 text-pretty">{paragrafos.map((p, i) => <p key={i} className={i === 0 ? 'whitespace-pre-line first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:leading-[0.9] first-letter:font-semibold' : 'whitespace-pre-line'}>{p}</p>)}</div>
              : <p className="text-sm text-muted-foreground">Ainda não contaram esta história. Abra o menu do livro (⋯) e escolha História.</p>}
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
              <Button variant="outline" className="h-11" asChild><Link to={`/viagens/${viagem.id}`}>Ver a viagem</Link></Button>
            </CardContent>
          </Card>
        )}
      </div>

      <VisualizadorDeFotos fotos={fotos} indice={aberta} aoMudar={setAberta} aoFechar={() => setAberta(null)} />
    </Carregavel>
  )
}
