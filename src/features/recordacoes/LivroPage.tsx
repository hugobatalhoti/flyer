import { ArrowLeft, BookText, ImagePlus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag, nomePais } from '@/components/Flag'
import { Carregavel, EmptyState } from '@/components/States'
import { Button } from '@/components/ui/button'
import { useDesktop } from '@/hooks/use-media-query'
import { fotosDoLivro, miniaturaDe } from '@/lib/data/recordacoes'
import { rotuloDaViagem } from '@/lib/destinos'
import { destinations, expenses, memories, memoryPhotos, trips } from '@/lib/data/store'
import { periodoCompacto } from '@/lib/datas'
import { totalGasto } from '@/lib/finance'
import { CarrosselDeFotos, GradeEditorial, VisualizadorDeFotos } from './Album'
import { CapaDoLivro } from './CapaDoLivro'
import { MenuDoLivro, enviarFotosDoLivro } from './EtapasDoLivro'
import { anoDe, fontesDeCapa } from './cores'

/**
 * Livro de recordações: capa, história e fotos, nesta ordem, em uma coluna de leitura.
 * Tudo em escala de cinza; a cor do livro só aparece na capa. A barra do topo tem só voltar e o menu ⋯ (sempre à direita).
 */
export function LivroPage() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const desktop = useDesktop()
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
  const passeios = [...new Set(gastosDaViagem.filter((g) => g.category === 'passeios' && g.description).map((g) => g.description))]
  const daCapa = livro.cover_url ? fotos.find((f) => f.url === livro.cover_url) : undefined
  const fonte = fontesDeCapa[livro.cover_font] ?? fontesDeCapa.padrao
  const paragrafos = livro.story.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  const quando = viagem ? periodoCompacto(viagem.start_date, viagem.end_date) : anoDe(livro)
  const adicionar = () => entrada.current?.click()

  return (
    <Carregavel>
      {desktop && <h1 className="sr-only">{livro.title}</h1>}
      <div className="mx-auto max-w-4xl">
        {/* Barra superior: voltar à esquerda, menu ⋯ sempre no canto superior direito */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <Button variant="ghost" asChild className="-ml-3 h-11 gap-2 px-3 text-muted-foreground md:h-9"><Link to="/recordacoes"><ArrowLeft aria-hidden />Recordações</Link></Button>
          <MenuDoLivro livro={livro} aoExcluido={() => navegar('/recordacoes')} />
        </div>

        {/* Capa */}
        <header className="grid justify-items-center gap-5 text-center md:gap-6">
          <div className="w-44 md:w-56"><CapaDoLivro titulo={livro.title} subtitulo={livro.subtitle} cor={livro.color} fonte={livro.cover_font} foto={livro.cover_url} miniatura={daCapa ? miniaturaDe(daCapa) : null} /></div>
          <div className="grid max-w-xl justify-items-center gap-2">
            <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl" style={{ fontFamily: fonte.familia }}>{livro.title}</h2>
            {livro.subtitle && <p className="text-base text-muted-foreground">{livro.subtitle}</p>}
            <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              {quando && <span className="whitespace-nowrap">{quando}</span>}
              {viagem && <><span aria-hidden>·</span><span className="flex items-center gap-1.5"><Flag code={viagem.country_code} />{rotuloDaViagem(viagem, destinations.all())}, {nomePais(viagem.country_code)}</span></>}
            </p>
          </div>
        </header>

        {/* Fotos */}
        <section aria-labelledby="titulo-fotos" className="mt-12 border-t pt-8 md:mt-16 md:pt-10"
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setArrastando(true) } }}
          onDragLeave={() => setArrastando(false)}
          onDrop={(e) => { e.preventDefault(); setArrastando(false); void enviarFotosDoLivro(livro, [...e.dataTransfer.files]) }}>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="titulo-fotos" className="text-sm font-medium text-muted-foreground">Fotos{fotos.length > 0 && <span className="font-normal"> · {fotos.length}</span>}</h2>
            <Button variant="outline" className="h-11 md:h-9" onClick={adicionar}><ImagePlus aria-hidden />Adicionar fotos</Button>
            <input ref={entrada} type="file" accept="image/*" multiple hidden onChange={(e) => { void enviarFotosDoLivro(livro, [...(e.target.files ?? [])]); e.target.value = '' }} />
          </div>
          <div className="relative">
            {fotos.length === 0 ? (
              <div className="grid place-items-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center">
                <p className="text-sm text-muted-foreground">Este livro ainda não tem fotos.</p>
                <Button className="h-11" onClick={adicionar}><ImagePlus aria-hidden />Adicionar fotos</Button>
              </div>
            ) : desktop ? <GradeEditorial fotos={fotos} aoAbrir={setAberta} /> : <CarrosselDeFotos fotos={fotos} aoAbrir={setAberta} />}
            {arrastando && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-2xl border-2 border-dashed border-foreground/60 bg-background/80 text-lg font-medium">Solte as fotos para colocar no livro</div>}
          </div>
        </section>

        {/* História */}
        <section aria-labelledby="titulo-historia" className="mt-12 border-t pt-8 md:mt-16 md:pt-10">
          <h2 id="titulo-historia" className="mb-5 text-center text-sm font-medium text-muted-foreground">A história</h2>
          {paragrafos.length > 0 ? (
            <div className="selecionavel mx-auto grid max-w-[34rem] gap-5 font-serif text-lg leading-8 text-pretty md:text-xl md:leading-9">
              {paragrafos.map((p, i) => <p key={i} className={i === 0 ? 'whitespace-pre-line first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:leading-[0.9] first-letter:font-semibold' : 'whitespace-pre-line'}>{p}</p>)}
            </div>
          ) : (
            <div className="grid justify-items-center gap-3 py-6 text-center">
              <BookText className="size-6 text-muted-foreground" aria-hidden />
              <p className="max-w-xs text-sm text-muted-foreground">Ainda não contaram esta história. Abra o menu ⋯ e escolha História para escrever.</p>
            </div>
          )}
          {passeios.length > 0 && (
            <div className="mx-auto mt-8 grid max-w-[34rem] gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">O que fizeram</h3>
              <ul className="flex flex-wrap gap-2">{passeios.map((p) => <li key={p} className="rounded-full border px-3 py-1 text-sm">{p}</li>)}</ul>
            </div>
          )}
        </section>

        {/* A viagem */}
        {viagem && (
          <section aria-labelledby="titulo-viagem" className="mt-12 border-t pt-8 md:mt-16 md:pt-10">
            <h2 id="titulo-viagem" className="mb-4 text-sm font-medium text-muted-foreground">A viagem</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Quando</dt><dd className="mt-0.5 font-medium whitespace-nowrap">{periodoCompacto(viagem.start_date, viagem.end_date)}</dd></div>
              {gastosDaViagem.length > 0 && <div><dt className="text-muted-foreground">Gastaram, os dois juntos</dt><dd className="mt-0.5 text-lg font-semibold whitespace-nowrap tabular-nums"><AnimatedNumber valor={total} /></dd></div>}
            </dl>
            <Button variant="outline" className="mt-5 h-11" asChild><Link to={`/viagens/${viagem.id}`}>Ver a viagem</Link></Button>
          </section>
        )}
      </div>
      <VisualizadorDeFotos fotos={fotos} indice={aberta} aoMudar={setAberta} aoFechar={() => setAberta(null)} />
    </Carregavel>
  )
}
