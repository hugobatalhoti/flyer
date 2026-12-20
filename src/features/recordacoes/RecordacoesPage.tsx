import { BookHeart, ImagePlus, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import { Flag, nomePais } from '@/components/Flag'
import { PageHeader } from '@/components/PageHeader'
import { Carregavel } from '@/components/States'
import { Button } from '@/components/ui/button'
import { fotosDoLivro } from '@/lib/data/recordacoes'
import { destinations, memories, memoryPhotos, trips } from '@/lib/data/store'
import { formatPlace } from '@/lib/lugar'
import { livrosDoLugar } from '@/lib/recordacoes'
import type { Memory } from '@/lib/types'
import { anoDe, couro, hashDe, textoDaCapa } from './cores'
import { LivroFormDialog } from './LivroForm'

const LARGURA_BASE = 62, VAO = 12
/** A estante é ~1,8x o tamanho original no desktop; no celular fica em ~1,3x para caber. */
const escalaPara = (largura: number) => (largura < 640 ? 1.3 : 1.8)

/** Lombada minimalista: capa lisa, título na vertical lido de baixo para cima, sem animação própria no texto. */
function Lombada({ livro, fotos, indice, k, aoAbrir, abrindo }: { livro: Memory; fotos: number; indice: number; k: number; aoAbrir: () => void; abrindo: boolean }) {
  const h = hashDe(livro.id)
  const altura = Math.round((214 + h * 46) * k)
  const largura = Math.round((52 + Math.min(18, livro.title.length / 2) + h * 6) * k)
  const cor = textoDaCapa(livro.color)
  const ano = anoDe(livro)
  return (
    <button
      type="button"
      onClick={aoAbrir}
      title={livro.title}
      aria-label={`Abrir o livro ${livro.title}${ano ? `, ${ano}` : ''}, ${fotos} ${fotos === 1 ? 'foto' : 'fotos'}`}
      data-abrindo={abrindo || undefined}
      className="lombada relative shrink-0 cursor-pointer rounded-t-[3px] border border-b-0 border-foreground/15 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      style={{ width: largura, height: altura, '--i': indice, background: couro(livro.color), color: cor } as CSSProperties}
    >
      <span aria-hidden className="absolute inset-x-0 top-[5%] h-px bg-current opacity-30" />
      <span aria-hidden className="absolute inset-x-0 bottom-[5%] h-px bg-current opacity-30" />
      <span className="absolute inset-x-0 top-[9%] bottom-[16%] flex items-center justify-center px-1">
        <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-[17px] font-medium tracking-wide [writing-mode:vertical-rl] rotate-180" style={{ height: '100%', maxHeight: '100%' }}>{livro.title}</span>
      </span>
      {ano && <span aria-hidden className="absolute inset-x-0 bottom-[8%] text-center text-[11px] tracking-widest opacity-80">{ano}</span>}
    </button>
  )
}

function NovoLivro({ aoCriar, indice, k }: { aoCriar: () => void; indice: number; k: number }) {
  return (
    <button type="button" onClick={aoCriar} aria-label="Nova história" className="lombada group/novo relative flex shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-t-[3px] border border-b-0 border-dashed border-foreground/30 text-muted-foreground outline-none hover:border-foreground/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" style={{ width: Math.round(LARGURA_BASE * k), height: Math.round(226 * k), '--i': indice } as CSSProperties}>
      <Plus className="size-6" aria-hidden />
      <span className="text-xs font-medium [writing-mode:vertical-rl] rotate-180">Nova história</span>
    </button>
  )
}

/** Largura disponível da estante (para calcular a escala e quantos livros cabem por prateleira). */
function useLargura() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(960)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ler = () => setW(el.clientWidth)
    ler()
    const o = new ResizeObserver(ler)
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return [ref, w] as const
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
  const [abrindo, setAbrindo] = useState<string | null>(null)
  const [ref, largura] = useLargura()
  const k = escalaPara(largura)
  const porPrateleira = Math.max(2, Math.floor((largura - 48) / (Math.round(LARGURA_BASE * k) + VAO)))

  const livros = useMemo(() => livrosDoLugar(todos, viagens, dests, { pais, lugar }), [todos, viagens, dests, pais, lugar])
  const ordenados = useMemo(() => livros.slice().sort((a, b) => (a.happened_on ?? a.created_at.slice(0, 10)).localeCompare(b.happened_on ?? b.created_at.slice(0, 10))), [livros])
  const itens = useMemo(() => [...ordenados.map((l) => ({ tipo: 'livro' as const, l })), { tipo: 'novo' as const }], [ordenados])
  const prateleiras = useMemo(() => {
    const r: typeof itens[] = []
    for (let i = 0; i < itens.length; i += porPrateleira) r.push(itens.slice(i, i + porPrateleira))
    return r
  }, [itens, porPrateleira])
  const lugares = new Set(todos.map((l) => l.destination_id ?? l.trip_id ?? l.id)).size
  const filtro = lugar ? ordenados[0] ? viagens.find((t) => t.id === ordenados[0].trip_id) ?? dests.find((d) => d.id === ordenados[0].destination_id) : null : null

  function abrir(l: Memory) {
    if (abrindo) return
    setAbrindo(l.id)
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => navegar(`/recordacoes/${l.id}`), reduzir ? 0 : 700)
  }

  return (
    <>
      <PageHeader titulo="Recordações" descricao="A biblioteca de memórias de vocês: um livro para cada lugar que visitaram."
        acao={<Button onClick={() => setCriando(true)}><Plus aria-hidden />Nova história</Button>} />
      <Carregavel>
        <div className="mb-5 grid grid-cols-3 gap-3 sm:max-w-md">
          {[['Histórias', todos.length], ['Fotos', fotos.length], ['Lugares', lugares]].map(([r, v]) => (
            <div key={r as string} className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">{r}</p><p className="text-2xl font-semibold tabular-nums"><AnimatedNumber valor={v as number} formato="inteiro" /></p></div>
          ))}
        </div>

        {(pais || lugar) && (
          <p className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="flex items-center gap-1.5 rounded-full border px-3 py-1">{pais && <Flag code={pais} />}{lugar && filtro ? formatPlace(filtro.place, 'state_code' in filtro ? filtro.state_code : null) : pais ? nomePais(pais) : 'Este lugar'}</span>
            <Button variant="ghost" size="sm" asChild><Link to="/recordacoes"><X aria-hidden />Mostrar todos os livros</Link></Button>
          </p>
        )}

        <div ref={ref} className={`estante rounded-2xl border bg-card px-3 pt-10 pb-4 sm:px-6${abrindo ? ' estante-abrindo' : ''}`}>
          {todos.length === 0 && (
            <div className="mb-6 flex items-center gap-3 rounded-lg border bg-muted/40 p-4">
              <BookHeart className="size-6 shrink-0 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground">A estante está vazia. Crie o primeiro livro e coloque nele as fotos de um lugar que vocês visitaram.</p>
            </div>
          )}
          {prateleiras.map((linha, p) => (
            <div key={p} className="mb-10 last:mb-2">
              <ul className="sem-entrada flex items-end px-2" style={{ gap: VAO }}>
                {linha.map((it, i) => (
                  <li key={it.tipo === 'livro' ? it.l.id : 'novo'} className="flex">
                    {it.tipo === 'livro'
                      ? <Lombada livro={it.l} fotos={fotosDoLivro(fotos, it.l.id).length} indice={p * porPrateleira + i} k={k} abrindo={abrindo === it.l.id} aoAbrir={() => abrir(it.l)} />
                      : <NovoLivro indice={p * porPrateleira + i} k={k} aoCriar={() => setCriando(true)} />}
                  </li>
                ))}
              </ul>
              {/* a prateleira: só uma linha fina, em cinza do tema */}
              <div aria-hidden className="h-0.5 rounded-full bg-foreground/25 shadow-[0_2px_0_0_var(--border)]" />
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground"><ImagePlus className="size-4" aria-hidden />Abra um livro para ver o álbum e adicionar as fotos.</p>
      </Carregavel>
      <LivroFormDialog aberto={criando} aoMudar={setCriando} aoCriar={(m) => navegar(`/recordacoes/${m.id}`)} />
    </>
  )
}
