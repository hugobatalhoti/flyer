import { BookHeart, Plus, X } from 'lucide-react'
import { useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel } from '@/components/States'
import { Button } from '@/components/ui/button'
import { fotosDoLivro, miniaturaDe } from '@/lib/data/recordacoes'
import { destinations, memories, memoryPhotos, trips } from '@/lib/data/store'
import { formatPlace } from '@/lib/lugar'
import { livrosDoLugar, localDoLivro } from '@/lib/recordacoes'
import type { Memory, MemoryPhoto } from '@/lib/types'
import { anoDe, couro, textoDaCapa } from './cores'
import { LivroFormDialog } from './LivroForm'

/**
 * Capa de livro: lombada na esquerda (sulco e sombra), bordas de páginas na direita, a primeira foto do livro numa moldura
 * e o título em serifa. Sem foto, o título ocupa a capa com uma moldura fina. Só levanta um pouco ao passar o mouse.
 */
function Capa({ livro, fotos, pais, aoAbrir }: { livro: Memory; fotos: MemoryPhoto[]; pais: string | null; aoAbrir: () => void }) {
  const cor = textoDaCapa(livro.color)
  const ano = anoDe(livro)
  const primeira = fotos[0]
  return (
    <button type="button" onClick={aoAbrir} title={livro.title} aria-label={`Abrir o livro ${livro.title}${ano ? `, ${ano}` : ''}, ${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`}
      className="group/livro block w-full cursor-pointer text-left outline-none">
      <span className="relative block aspect-[3/4] overflow-hidden rounded-l-[5px] rounded-r-[10px] shadow-[0_1px_2px_rgba(0,0,0,.25),0_14px_22px_-12px_rgba(0,0,0,.55)] ring-1 ring-black/10 transition-transform duration-300 ease-out group-hover/livro:-translate-y-1 group-focus-visible/livro:-translate-y-1 group-focus-visible/livro:ring-2 group-focus-visible/livro:ring-ring motion-reduce:transition-none"
        style={{ background: couro(livro.color), color: cor } as CSSProperties}>
        {/* lombada: faixa mais escura, sulco e brilho */}
        <span aria-hidden className="absolute inset-y-0 left-0 w-[9%] bg-gradient-to-r from-black/35 via-black/15 to-transparent" />
        <span aria-hidden className="absolute inset-y-0 left-[9%] w-px bg-white/30" />
        <span aria-hidden className="absolute inset-y-0 left-[10%] w-px bg-black/20" />
        {/* páginas na borda direita */}
        <span aria-hidden className="absolute inset-y-[2%] right-0 w-[3%] bg-[repeating-linear-gradient(to_bottom,rgba(255,255,255,.55)_0_1px,rgba(0,0,0,.12)_1px_3px)] opacity-60" />
        {primeira ? (
          <>
            <span className="absolute inset-x-[15%] top-[8%] bottom-[37%] overflow-hidden rounded-[3px] bg-black/10 shadow-[0_0_0_1px_rgba(0,0,0,.18),0_0_0_4px_rgba(255,255,255,.22)]">
              <img src={miniaturaDe(primeira)} alt="" loading="lazy" decoding="async" className="size-full object-cover" onError={(e) => { if (e.currentTarget.src !== primeira.url) e.currentTarget.src = primeira.url }} />
            </span>
            <span className="absolute inset-x-[15%] bottom-[7%] block">
              <span className="block font-serif text-[clamp(0.85rem,3.9vw,1.1rem)] leading-tight font-semibold tracking-wide [text-wrap:balance]">{livro.title}</span>
            </span>
          </>
        ) : (
          <span className="absolute inset-[7%_6%_7%_15%] grid place-items-center rounded-[3px] border border-current/30 p-3 text-center">
            <span>
              <span className="block font-serif text-[clamp(1.1rem,6vw,1.6rem)] leading-snug font-semibold tracking-wide [text-wrap:balance]">{livro.title}</span>
              {livro.subtitle && <span className="mt-2 block text-xs leading-5 opacity-80">{livro.subtitle}</span>}
            </span>
          </span>
        )}
      </span>
      <span className="mt-2.5 flex items-center justify-between gap-2 px-0.5 text-xs leading-5 text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5">{pais && <Flag code={pais} />}<span className="truncate">{ano ?? 'Sem data'}</span></span>
        <span className="shrink-0 tabular-nums">{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</span>
      </span>
    </button>
  )
}

function NovaCapa({ aoCriar }: { aoCriar: () => void }) {
  return (
    <button type="button" onClick={aoCriar} aria-label="Nova história" className="group/novo block w-full cursor-pointer text-left outline-none">
      <span className="grid aspect-[3/4] place-items-center rounded-l-[5px] rounded-r-[10px] border-2 border-dashed border-border bg-muted/30 text-muted-foreground transition-colors group-hover/novo:bg-accent/60 group-focus-visible/novo:ring-2 group-focus-visible/novo:ring-ring">
        <span className="grid place-items-center gap-2 px-3 text-center"><Plus className="size-7" aria-hidden /><span className="text-sm font-medium leading-5">Nova história</span></span>
      </span>
      <span aria-hidden className="mt-2.5 block text-xs leading-5">&nbsp;</span>
    </button>
  )
}

export function RecordacoesPage() {
  const todos = memories.useRows()
  const fotos = memoryPhotos.useRows()
  const viagens = trips.useRows()
  const dests = destinations.useRows()
  const navegar = useNavigate()
  const [params] = useSearchParams()
  const pais = params.get('pais'), lugar = params.get('lugar')
  const [criando, setCriando] = useState(false)

  const livros = useMemo(() => livrosDoLugar(todos, viagens, dests, { pais, lugar }), [todos, viagens, dests, pais, lugar])
  const ordenados = useMemo(() => livros.slice().sort((a, b) => (a.happened_on ?? a.created_at.slice(0, 10)).localeCompare(b.happened_on ?? b.created_at.slice(0, 10))), [livros])
  const lugares = new Set(todos.map((l) => l.destination_id ?? l.trip_id ?? l.id)).size
  const filtro = lugar ? ordenados[0] ? viagens.find((t) => t.id === ordenados[0].trip_id) ?? dests.find((d) => d.id === ordenados[0].destination_id) : null : null

  return (
    <>
      <PageHeader titulo="Recordações" descricao="A biblioteca de memórias de vocês: um livro para cada lugar que visitaram."
        acao={<Button onClick={() => setCriando(true)} className="max-md:hidden"><Plus aria-hidden />Nova história</Button>} />
      <Carregavel>
        <div className="mb-6 grid grid-cols-3 gap-3 sm:max-w-md">
          {[['Histórias', todos.length], ['Fotos', fotos.length], ['Lugares', lugares]].map(([r, v]) => (
            <div key={r as string} className="rounded-lg border p-3"><p className="text-xs leading-5 text-muted-foreground">{r}</p><p className="text-2xl font-semibold tabular-nums"><AnimatedNumber valor={v as number} formato="inteiro" /></p></div>
          ))}
        </div>

        {(pais || lugar) && (
          <p className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="flex items-center gap-1.5 rounded-full border px-3 py-1">{pais && <Flag code={pais} />}{lugar && filtro ? formatPlace(filtro.place, 'state_code' in filtro ? filtro.state_code : null) : pais ?? ''}</span>
            <Button variant="ghost" size="sm" asChild><Link to="/recordacoes"><X aria-hidden />Mostrar todos os livros</Link></Button>
          </p>
        )}

        {todos.length === 0 && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border bg-muted/40 p-4">
            <BookHeart className="size-6 shrink-0 text-muted-foreground" aria-hidden />
            <p className="text-sm text-muted-foreground">Ainda não há livros. Crie o primeiro e coloque nele as fotos de um lugar que vocês visitaram.</p>
          </div>
        )}
        <ul className="sem-entrada grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
          {ordenados.map((l) => (
            <li key={l.id}><Capa livro={l} fotos={fotosDoLivro(fotos, l.id)} pais={localDoLivro(l, viagens, dests)?.code ?? null} aoAbrir={() => navegar(`/recordacoes/${l.id}`)} /></li>
          ))}
          <li><NovaCapa aoCriar={() => setCriando(true)} /></li>
        </ul>
      </Carregavel>
      <LivroFormDialog aberto={criando} aoMudar={setCriando} aoCriar={(m) => navegar(`/recordacoes/${m.id}`)} />
    </>
  )
}
