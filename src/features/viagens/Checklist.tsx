import { MoreHorizontal, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { IconButton } from '@/components/IconButton'
import { PessoaAvatar } from '@/components/PessoaAvatar'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { usePeople } from '@/hooks/use-people'
import { useAuth } from '@/lib/auth'
import { gerarChecklist, porCategoria, ordenarItens, progresso, progressoGeral } from '@/lib/checklist'
import { checklist, trips } from '@/lib/data/store'
import { labels, type ChecklistItem, type Person, type Trip } from '@/lib/types'

const quando = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '')
const corDaPessoa: Record<Person, string> = { hugo: '[&_[data-slot=progress-indicator]]:!bg-[var(--person-hugo)]', cecilia: '[&_[data-slot=progress-indicator]]:!bg-[var(--person-cecilia)]' }

/** Cada pessoa tem a própria lista, gerada do catálogo na primeira abertura; os dois veem e editam as duas. */
export function Checklist({ viagem }: { viagem: Trip }) {
  const todos = checklist.useRows().filter((i) => i.trip_id === viagem.id)
  const pessoas = usePeople()
  const { pessoa } = useAuth()
  const g = progressoGeral(todos)

  // Primeira abertura: monta a lista de cada pessoa (sem duplicar nem apagar nada) e marca a viagem como gerada.
  useEffect(() => {
    if (viagem.checklist_seeded) return
    const { inserir, associar } = gerarChecklist(checklist.all().filter((i) => i.trip_id === viagem.id), viagem.country_code)
    const eu: Person = pessoa ?? 'hugo'
    for (const a of associar) checklist.update(a.id, { catalog_key: a.catalog_key, category: a.category })
    for (const n of inserir) checklist.insert({ trip_id: viagem.id, text: n.text, done: false, owner: n.owner, created_by: eu, checked_by: null, checked_at: null, category: n.category, catalog_key: n.catalog_key })
    trips.update(viagem.id, { checklist_seeded: true })
  }, [viagem.id, viagem.country_code, viagem.checklist_seeded, pessoa])

  const colunas: { chave: string; rotulo: string; p: ReturnType<typeof progresso>; cor?: string }[] = [
    { chave: 'geral', rotulo: 'Geral', p: g },
    { chave: 'hugo', rotulo: pessoas.hugo, p: g.hugo, cor: corDaPessoa.hugo },
    { chave: 'cecilia', rotulo: pessoas.cecilia, p: g.cecilia, cor: corDaPessoa.cecilia },
  ]
  return (
    <div className="grid gap-4">
      <Card className="gap-0 py-0">
        <CardContent className="grid grid-cols-1 p-0 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {colunas.map((c, i) => (
            <div key={c.chave} className="contents">
              {i > 0 && <><Separator className="md:hidden" /><Separator orientation="vertical" className="hidden md:block" /></>}
              <div className="grid gap-2 p-6">
                <p className="text-sm font-medium text-muted-foreground">{c.rotulo}</p>
                <p className="text-4xl font-semibold tracking-tight tabular-nums">{c.p.pct}%</p>
                <p className="text-sm text-muted-foreground">{c.p.feitos} de {c.p.total} {c.p.total === 1 ? 'item' : 'itens'}</p>
                <Progress value={c.p.pct} aria-label={`Progresso: ${c.rotulo}`} className={c.cor ?? ''} />
                <p className="text-sm text-muted-foreground">{c.p.faltam === 0 && c.p.total > 0 ? 'Tudo pronto' : `faltam ${c.p.faltam}`}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {(['hugo', 'cecilia'] as const).map((d, i) => <div key={d} className="entrada min-w-0" style={{ '--i': i } as React.CSSProperties}><ListaDaPessoa tripId={viagem.id} dono={d} itens={todos.filter((x) => x.owner === d)} /></div>)}
      </div>
    </div>
  )
}

function ListaDaPessoa({ tripId, dono, itens }: { tripId: string; dono: Person; itens: ChecklistItem[] }) {
  const pessoas = usePeople()
  const { pessoa } = useAuth()
  const eu: Person = pessoa ?? 'hugo'
  const [texto, setTexto] = useState('')
  const grupos = porCategoria(itens)
  const [abertas, setAbertas] = useState<string[] | null>(null)
  const padrao = grupos[0] ? [grupos[0].categoria] : []

  const adicionar = () => {
    const t = texto.trim()
    if (!t) return
    // itens digitados à mão entram em "Outros"
    checklist.insert({ trip_id: tripId, text: t, done: false, owner: dono, created_by: eu, checked_by: null, checked_at: null, category: 'outros', catalog_key: null })
    setTexto('')
    setAbertas((a) => [...new Set([...(a ?? padrao), 'outros'])])
  }
  const marcar = (i: ChecklistItem, v: boolean) => checklist.update(i.id, v ? { done: true, checked_by: eu, checked_at: new Date().toISOString() } : { done: false, checked_by: null, checked_at: null })
  const remover = (i: ChecklistItem) => {
    checklist.remove(i.id)
    toast.info(`“${i.text}” removido.`, { action: { label: 'Desfazer', onClick: () => checklist.insert({ trip_id: i.trip_id, text: i.text, done: i.done, owner: i.owner, created_by: i.created_by, checked_by: i.checked_by, checked_at: i.checked_at, category: i.category, catalog_key: i.catalog_key }) } })
  }

  return (
    <Card>
      <CardHeader className="flex items-center gap-3">
        <PessoaAvatar person={dono} anel className="ml-1 size-9" />
        <h3 className="min-w-0 flex-1 truncate font-semibold">{pessoas[dono]}{dono === eu && <span className="font-normal text-muted-foreground"> (você)</span>}</h3>
      </CardHeader>
      <CardContent className="grid gap-3">
        {grupos.length > 0 && (
          <Accordion type="multiple" value={abertas ?? padrao} onValueChange={setAbertas}>
            {grupos.map((gr) => (
              <AccordionItem key={gr.categoria} value={gr.categoria}>
                <AccordionTrigger className="min-h-11 py-2">
                  <span className="flex flex-1 items-center justify-between gap-2 pr-2">{labels.checklistCategory[gr.categoria]}<Badge variant="secondary">{gr.feitos}/{gr.total}</Badge></span>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="grid">
                    {ordenarItens(gr.itens).map((i) => <ItemLinha key={i.id} i={i} marcar={marcar} remover={remover} />)}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); adicionar() }}>
          <Input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Adicionar item" aria-label={`Adicionar item ao checklist de ${pessoas[dono]}`} />
          <IconButton type="submit" label="Adicionar item" variant="outline" disabled={!texto.trim()}><Plus aria-hidden /></IconButton>
        </form>
      </CardContent>
    </Card>
  )
}

function ItemLinha({ i, marcar, remover }: { i: ChecklistItem; marcar: (i: ChecklistItem, v: boolean) => void; remover: (i: ChecklistItem) => void }) {
  const pessoas = usePeople()
  // quem adicionou só aparece nos itens digitados à mão; quem marcou aparece nos concluídos
  const nota = [!i.catalog_key && `adicionado por ${pessoas[i.created_by]}`, i.done && i.checked_by && `marcado por ${pessoas[i.checked_by]}, ${quando(i.checked_at)}`].filter(Boolean).join(' · ')
  return (
    <li className="group/item flex items-center gap-3 border-b py-2 last:border-b-0">
      <Checkbox id={`c-${i.id}`} checked={i.done} onCheckedChange={(v) => marcar(i, v === true)} />
      <div className="min-w-0 flex-1">
        <label htmlFor={`c-${i.id}`} className={`block py-1 text-sm ${i.done ? 'text-muted-foreground line-through' : ''}`}>{i.text}</label>
        {nota && <p className="text-xs text-muted-foreground">{nota}</p>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton label={`Opções de ${i.text}`} className="-mr-3 md:-mr-2 md:opacity-0 md:transition-opacity md:group-hover/item:opacity-100 md:group-focus-within/item:opacity-100 md:data-[state=open]:opacity-100"><MoreHorizontal className="size-5" aria-hidden /></IconButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem variant="destructive" onSelect={() => remover(i)}><Trash2 aria-hidden />Remover</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
